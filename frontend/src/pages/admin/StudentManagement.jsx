import { useState, useEffect } from 'react';
import { getStudents, createStudent, updateStudent, deleteStudent, getPrograms } from '../../services/api';
import { GraduationCap, Plus, Edit2, Trash2, Search, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

export default function StudentManagement() {
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  
  const [formData, setFormData] = useState({
    reg_no: '', name: '', email: '', program_code: '', semester: '', status: 'ACTIVE', cgpa: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [res, progRes] = await Promise.all([getStudents(), getPrograms()]);
      setStudents(res.data.students || []);
      setPrograms(progRes.data.programs || []);
    } catch (err) {
      setError('Failed to fetch students data');
    } finally {
      setLoading(false);
    }
  };

  const openModal = (student = null) => {
    setError('');
    setEditingStudent(student);
    if (student) {
      setFormData({
        reg_no: student.reg_no, name: student.name, email: student.email || '',
        program_code: student.program_code, semester: student.semester, status: student.status, cgpa: student.cgpa
      });
    } else {
      setFormData({ reg_no: '', name: '', email: '', program_code: '', semester: '', status: 'ACTIVE', cgpa: '' });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      const payload = { ...formData, semester: parseInt(formData.semester, 10), cgpa: parseFloat(formData.cgpa) || 0.00 };
      if (editingStudent) {
        await updateStudent(editingStudent.student_id, payload);
      } else {
        await createStudent(payload);
      }
      closeModal();
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await deleteStudent(id);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete student');
    }
  };

  const filteredStudents = students.filter(s => 
    s.reg_no.includes(searchTerm) || s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="text-center p-8 text-slate-500">Loading students...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-primary-600" />
            Student Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">Full manual CRUD overrides for academic records.</p>
        </div>
        <button
          onClick={() => openModal()}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-700 flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Student
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div className="relative w-full max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Registration Number or Name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold">Registration No.</th>
                <th className="px-6 py-4 font-semibold">Name</th>
                <th className="px-6 py-4 font-semibold">Program</th>
                <th className="px-6 py-4 font-semibold text-center">Semester</th>
                <th className="px-6 py-4 font-semibold text-center">CGPA</th>
                <th className="px-6 py-4 font-semibold text-center">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-slate-500 font-medium bg-slate-50/50">
                    No students found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map(student => (
                  <tr key={student.student_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{student.reg_no}</td>
                    <td className="px-6 py-4">
                      <div>{student.name}</div>
                      <div className="text-xs text-slate-400">{student.email || '—'}</div>
                    </td>
                    <td className="px-6 py-4">{student.branch_name} <span className="text-xs text-slate-400 block">{student.program_code}</span></td>
                    <td className="px-6 py-4 text-center">{student.semester}</td>
                    <td className="px-6 py-4 text-center font-medium">{student.cgpa}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={clsx(
                        "px-2.5 py-1 rounded-full text-xs font-semibold",
                        student.status === 'ACTIVE' ? "bg-green-100 text-green-700" :
                        student.status === 'DETAINED' ? "bg-red-100 text-red-700" :
                        "bg-blue-100 text-blue-700"
                      )}>
                        {student.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openModal(student)} className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(student.student_id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">×</button>
            </div>
            
            {error && (
              <div className="mx-6 mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center gap-2 border border-red-100">
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Registration No</label>
                  <input
                    type="text" required disabled={!!editingStudent}
                    value={formData.reg_no} onChange={(e) => setFormData({...formData, reg_no: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500 disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text" required
                    value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Email <span className="text-slate-400 font-normal">(Optional)</span></label>
                <input
                  type="email"
                  value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Program</label>
                  <select
                    required value={formData.program_code} onChange={(e) => setFormData({...formData, program_code: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500 bg-white"
                  >
                    <option value="">Select Program</option>
                    {programs.map(p => (
                      <option key={p.program_code} value={p.program_code}>{p.branch_name} ({p.program_code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Semester (1-10)</label>
                  <input
                    type="number" required min="1" max="10"
                    value={formData.semester} onChange={(e) => setFormData({...formData, semester: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">CGPA (0-10)</label>
                  <input
                    type="number" step="0.01" min="0" max="10"
                    value={formData.cgpa} onChange={(e) => setFormData({...formData, cgpa: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    required value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 outline-none focus:border-primary-500 bg-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DETAINED">DETAINED</option>
                    <option value="GRADUATED">GRADUATED</option>
                  </select>
                </div>
              </div>
              
              {!editingStudent && (
                <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded">
                  New users will be assigned their <b>Registration Number</b> as a temporary password.
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg text-slate-600 font-medium hover:bg-slate-100 transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2 rounded-lg bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors">
                  {editingStudent ? 'Save Changes' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
