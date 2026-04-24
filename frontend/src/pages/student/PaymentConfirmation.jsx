import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Calendar } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function PaymentConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!location.state) {
      navigate('/student/dashboard', { replace: true });
      return;
    }
    setData(location.state);
  }, [location.state, navigate]);

  if (!data) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Payment Successful!</h2>
        <p className="text-slate-500 font-medium mt-1">Your examination registration is confirmed</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Registration Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Event</p>
                  <p className="text-sm font-medium text-slate-800">{data.event?.academic_year} {data.event?.event_type}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Amount Paid</p>
                  <p className="text-sm font-medium text-slate-800">Rs. {data.amount_paid}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Confirmation Number</p>
                  <p className="text-sm font-medium text-slate-800">{data.payment_reference}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Subjects Registered</p>
                  <ul className="text-sm text-slate-600 space-y-1">
                    {data.subjects?.map((subject, index) => (
                      <li key={index}>- {subject.subject_name} ({subject.subject_code})</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => navigate('/student/schedule')}
                className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white py-3 px-6 rounded-xl font-bold hover:bg-slate-800 transition-colors"
              >
                <Calendar className="w-4 h-4" />
                View Schedule
              </button>
              <button
                onClick={() => navigate('/student/admit-cards')}
                className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-6 rounded-xl font-bold hover:bg-blue-700 transition-colors"
              >
                <FileText className="w-4 h-4" />
                Download Admit Card
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
