import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronLeft, CreditCard, Loader2, XCircle } from 'lucide-react';
import clsx from 'clsx';
import { createOrder, verifyPayment } from '../../services/api';

export default function MockPayment() {
  const location = useLocation();
  const navigate = useNavigate();
  const registrationId = location.state?.registration_id;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (!registrationId) {
      navigate('/student/dashboard', { replace: true });
      return;
    }
    createPaymentOrder();
  }, [registrationId, navigate]);

  const createPaymentOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await createOrder(registrationId);
      setOrder(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initialize payment gateway.');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentAction = async (action) => {
    setProcessing(true);
    setError('');
    try {
      const res = await verifyPayment({
        registration_id: registrationId,
        order_id: order.order_id,
        action,
      });
      if (action === 'success') {
        navigate('/student/payment/confirmation', { state: res.data });
      } else {
        setStatus('failure');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Payment verification failed.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="w-12 h-12 animate-spin text-primary-500" /></div>;

  if (status === 'failure') {
    return (
      <div className="max-w-md mx-auto mt-10 p-8 bg-white rounded-3xl border border-red-100 shadow-xl shadow-red-500/5 text-center animate-in zoom-in-95 duration-500">
        <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <XCircle className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Payment Failed</h2>
        <p className="text-slate-500 font-medium mb-8">
          The transaction was declined by the simulated bank. Please try again.
        </p>
        <button
          onClick={() => {
            setStatus('idle');
            createPaymentOrder();
          }}
          className="w-full bg-primary-600 text-white py-4 rounded-2xl font-bold hover:bg-primary-700 transition-all"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <button
        onClick={() => navigate('/student/dashboard')}
        className="flex items-center gap-2 text-slate-500 font-bold hover:text-slate-800 transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
        Back to Dashboard
      </button>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-900 p-8 text-white">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Payment for</p>
              <h2 className="text-2xl font-bold">{order?.event_type} Exam {order?.academic_year}</h2>
              <p className="text-slate-400 text-sm font-medium mt-1">Student: {order?.student_name} ({order?.reg_no})</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Amount Due</p>
              <p className="text-3xl font-black text-primary-400">Rs. {order?.amount}</p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 text-red-700 text-sm font-medium border border-red-100">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
              <p className="leading-snug">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary-500" />
              Simulated Payment Gateway
            </h3>
            <p className="text-slate-500 text-sm font-medium leading-relaxed">
              This is a secure simulation. Select an action below to test the payment workflow integration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => handlePaymentAction('success')}
              disabled={processing}
              className={clsx(
                'flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border-2 transition-all group',
                'border-emerald-100 bg-emerald-50/30 hover:border-emerald-500 hover:bg-emerald-50',
                processing && 'opacity-50 cursor-not-allowed'
              )}
            >
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="text-center">
                <p className="font-bold text-slate-800">Pay Now</p>
                <p className="text-xs text-slate-500 font-medium">Verify CONFIRMED status</p>
              </div>
            </button>

            <button
              onClick={() => handlePaymentAction('failure')}
              disabled={processing}
              className={clsx(
                'flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border-2 transition-all group',
                'border-red-100 bg-red-50/30 hover:border-red-500 hover:bg-red-50',
                processing && 'opacity-50 cursor-not-allowed'
              )}
            >
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform">
                <XCircle className="w-6 h-6" />
              </div>
              <div className="text-center">
                <p className="font-bold text-slate-800">Simulate Failure</p>
                <p className="text-xs text-slate-500 font-medium">Verify FAILED status</p>
              </div>
            </button>
          </div>

          {processing && (
            <div className="flex items-center justify-center gap-3 text-slate-500 font-bold animate-pulse py-4">
              <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
              <span>Verifying with simulated bank...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
