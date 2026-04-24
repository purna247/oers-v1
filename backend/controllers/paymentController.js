const registrationModel = require('../models/registrationModel');
const registrationSubjectModel = require('../models/registrationSubjectModel');
const db = require('../config/db');

/**
 * POST /api/v1/payment/create-order
 * Body: { registration_id }
 */
async function createOrder(req, res) {
  const { registration_id } = req.body;
  if (!registration_id) return res.status(400).json({ message: 'registration_id is required' });

  try {
    const reg = await registrationModel.findById(registration_id);
    if (!reg) return res.status(404).json({ message: 'Registration not found' });
    if (reg.payment_status === 'CONFIRMED') {
      return res.status(409).json({ message: 'Payment already confirmed' });
    }

    // Determine fee based on today vs window dates
    const today = new Date();
    const regEnd = new Date(reg.registration_end);
    const lateFeeEnd = new Date(reg.late_fee_end);

    let fee_to_pay;
    if (today <= regEnd) {
      fee_to_pay = reg.base_fee;
    } else if (today <= lateFeeEnd) {
      fee_to_pay = reg.base_fee + reg.late_fee;
    } else {
      // Window closed — but if INITIATED allow completion per spec rule 19
      fee_to_pay = reg.fee_paid || reg.base_fee;
    }

    const payment_order_id = `mock_order_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await registrationModel.setOrderId(registration_id, payment_order_id);

    return res.json({
      order_id: payment_order_id,
      amount: fee_to_pay,
      currency: 'INR',
      registration_id,
      student_name: reg.student_name,
      reg_no: reg.reg_no,
      academic_year: reg.academic_year,
      event_type: reg.event_type,
    });
  } catch (err) {
    console.error('[PAYMENT] createOrder error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * POST /api/v1/payment/verify
 * Body: { registration_id, order_id, action: 'success' | 'failure' }
 * THE CRITICAL TRANSACTION — payment confirmation + subject snapshot.
 */
async function verifyPayment(req, res) {
  const { registration_id, order_id, action } = req.body;
  if (!registration_id || !order_id || !action) {
    return res.status(400).json({ message: 'registration_id, order_id, and action are required' });
  }

  try {
    const reg = await registrationModel.findById(registration_id);
    if (!reg) return res.status(404).json({ message: 'Registration not found' });
    if (reg.payment_status === 'CONFIRMED') {
      return res.status(409).json({ message: 'Payment already confirmed' });
    }

    if (action === 'failure') {
      await registrationModel.failPayment(registration_id);
      return res.json({ status: 'FAILED', message: 'Payment failed' });
    }

    if (action === 'success') {
      // Determine the actual fee charged
      const today = new Date();
      const regEnd = new Date(reg.registration_end);
      const lateFeeEnd = new Date(reg.late_fee_end);

      let fee_to_pay;
      if (today <= regEnd) {
        fee_to_pay = reg.base_fee;
      } else if (today <= lateFeeEnd) {
        fee_to_pay = reg.base_fee + reg.late_fee;
      } else {
        fee_to_pay = reg.fee_paid || reg.base_fee;
      }

      const payment_reference = `mock_txn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const client = await db.connect();
      try {
        await client.query('BEGIN');
        await registrationModel.confirmPayment(registration_id, payment_reference, fee_to_pay, client);
        await registrationSubjectModel.insertSnapshot(registration_id, reg.program_code, reg.semester, client);
        const subjectsResult = await client.query(
          `SELECT s.subject_code, s.subject_name
           FROM registration_subjects rs
           JOIN subjects s ON rs.subject_id = s.subject_id
           WHERE rs.registration_id = $1
           ORDER BY s.subject_name`,
          [registration_id]
        );
        await client.query('COMMIT');

        return res.json({
          status: 'CONFIRMED',
          payment_reference,
          amount_paid: fee_to_pay,
          registration_id,
          event: {
            event_id: reg.event_id,
            academic_year: reg.academic_year,
            event_type: reg.event_type,
            program_code: reg.program_code,
            semester: reg.semester,
          },
          subjects: subjectsResult.rows,
        });
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('[PAYMENT] verifyPayment TX error:', err);
        return res.status(500).json({ message: 'Payment confirmation failed — please contact admin' });
      } finally {
        client.release();
      }
    }

    return res.status(400).json({ message: 'action must be "success" or "failure"' });
  } catch (err) {
    console.error('[PAYMENT] verifyPayment error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * GET /api/v1/payment/status/:registration_id
 * Student re-checks an interrupted payment.
 */
async function paymentStatus(req, res) {
  const { registration_id } = req.params;
  try {
    const reg = await registrationModel.findById(registration_id);
    if (!reg) return res.status(404).json({ message: 'Registration not found' });

    return res.json({
      registration_id: reg.registration_id,
      payment_status: reg.payment_status,
      fee_paid: reg.fee_paid,
      payment_reference: reg.payment_reference,
      payment_order_id: reg.payment_order_id,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = { createOrder, verifyPayment, paymentStatus };
