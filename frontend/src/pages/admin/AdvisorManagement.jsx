import { useState, useEffect } from 'react';
import { Trash2, CheckCircle2 } from 'lucide-react';
import { getAdvisors, deactivateAdvisor } from '../../services/api';
import DataTable from '../../components/DataTable';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';
import StatusBadge from '../../components/StatusBadge';

export default function AdvisorManagement() {
  const [advisors, setAdvisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [deactivateConfirm, setDeactivateConfirm] = useState(null);

  useEffect(() => {
    fetchAdvisors();
  }, []);

  const fetchAdvisors = async () => {
    try {
      setLoading(true);
      const res = await getAdvisors();
      setAdvisors(res.data.advisors || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load advisors');
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await deactivateAdvisor(id);
      setSuccess('Advisor deactivated successfully');
      fetchAdvisors();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to deactivate advisor');
    } finally {
      setDeactivateConfirm(null);
    }
  };

  const columns = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'program_code', header: 'Program' },
    { key: 'semester', header: 'Semester' },
    {
      key: 'active',
      header: 'Status',
      render: (value) => <StatusBadge status={value ? 'active' : 'inactive'}>{value ? 'Active' : 'Inactive'}</StatusBadge>
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (value, row) => (
        row.active ? (
          <button
            onClick={() => setDeactivateConfirm(row)}
            className="text-red-600 hover:text-red-800 p-1"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        ) : null
      )
    }
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Advisor Management</h2>
        <p className="text-slate-500 font-medium mt-1">Manage faculty advisors</p>
      </div>

      {error && <ErrorMessage error={error} />}
      {success && (
        <div className="flex items-start gap-4 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm animate-in zoom-in-95">
          <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-emerald-800">Success</h4>
            <p className="text-sm text-emerald-600 mt-1 font-medium">{success}</p>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={advisors}
        loading={loading}
        emptyMessage="No advisors found"
      />

      <ConfirmDialog
        isOpen={!!deactivateConfirm}
        title="Deactivate Advisor"
        message={`Are you sure you want to deactivate ${deactivateConfirm?.name}? They will no longer be able to access the system.`}
        confirmText="Deactivate"
        onConfirm={() => handleDeactivate(deactivateConfirm?.user_id)}
        onCancel={() => setDeactivateConfirm(null)}
        type="danger"
      />
    </div>
  );
}
