import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, CreditCard, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';
import { getStudentEvents, registerForEvent } from '../../services/api';
import ErrorMessage from '../../components/ErrorMessage';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';

export default function RegisterExam() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [registering, setRegistering] = useState(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await getStudentEvents();
      setEvents(res.data.events || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const getFeeDisplay = (event) => {
    if (event.window_status === 'OPEN') {
      return { fee: event.base_fee, status: 'open', label: 'Open' };
    }
    if (event.window_status === 'LATE') {
      return { fee: event.fee_to_pay, status: 'late', label: 'Late Registration' };
    }
    return { fee: null, status: 'closed', label: 'Registration Closed' };
  };

  const handleRegister = async (event) => {
    setRegistering(event.event_id);
    setError('');
    try {
      const res = await registerForEvent({ event_id: event.event_id });
      navigate('/student/payment', { state: { registration_id: res.data.registration_id } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register');
    } finally {
      setRegistering(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Register for Exam</h2>
        <p className="text-slate-500 font-medium mt-1">Select an examination event to register</p>
      </div>

      {error && <ErrorMessage error={error} />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((event) => {
          const feeInfo = getFeeDisplay(event);
          const registration = event.existing_registration;
          const isConfirmed = registration?.payment_status === 'CONFIRMED';
          const isResume = registration && registration.payment_status !== 'CONFIRMED';
          const isDisabled = feeInfo.status === 'closed' || registering === event.event_id || isConfirmed;

          return (
            <div key={event.event_id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{event.program_code}</h3>
                  <p className="text-sm text-slate-500">Semester {event.semester} | {event.event_type}</p>
                </div>
                <StatusBadge status={feeInfo.status}>{feeInfo.label}</StatusBadge>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Calendar className="w-4 h-4" />
                  <span>Exam: {new Date(event.exam_start).toLocaleDateString()} - {new Date(event.exam_end).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <CreditCard className="w-4 h-4" />
                  <span>Fee: {feeInfo.fee ? `Rs. ${feeInfo.fee}` : 'N/A'}</span>
                </div>
              </div>

              <button
                onClick={() => handleRegister(event)}
                disabled={isDisabled}
                className={clsx(
                  'w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold transition-all',
                  isDisabled
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98]'
                )}
              >
                {registering === event.event_id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {registering === event.event_id ? 'Registering...' : isConfirmed ? 'Registered' : isResume ? 'Resume Payment' : 'Register'}
              </button>
            </div>
          );
        })}
      </div>

      {events.length === 0 && !loading && (
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-600 mb-2">No Events Available</h3>
          <p className="text-slate-500">There are no examination events available for registration at this time.</p>
        </div>
      )}
    </div>
  );
}
