import clsx from 'clsx';

export default function StatusBadge({ status, children }) {
  const statusStyles = {
    active: 'bg-green-100 text-green-800 border-green-200',
    inactive: 'bg-gray-100 text-gray-800 border-gray-200',
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    eligible: 'bg-green-100 text-green-800 border-green-200',
    not_eligible: 'bg-red-100 text-red-800 border-red-200',
    confirmed: 'bg-blue-100 text-blue-800 border-blue-200',
    cancelled: 'bg-gray-100 text-gray-800 border-gray-200',
    open: 'bg-green-100 text-green-800 border-green-200',
    closed: 'bg-red-100 text-red-800 border-red-200',
    late: 'bg-orange-100 text-orange-800 border-orange-200',
  };

  return (
    <span className={clsx(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
      statusStyles[status] || 'bg-gray-100 text-gray-800 border-gray-200'
    )}>
      {children}
    </span>
  );
}