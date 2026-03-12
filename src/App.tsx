import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  GraduationCap, 
  LogOut, 
  Plus, 
  Search,
  ChevronRight,
  BarChart3,
  AlertCircle,
  CheckCircle2,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FirebaseProvider, useFirebase } from './FirebaseContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  addDoc, 
  serverTimestamp,
  doc,
  setDoc,
  orderBy
} from 'firebase/firestore';
import { db } from './firebase';
import { Student, Assessment, Mark, YearGroup, getGradesForYear, GradeBoundary } from './types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import { Upload } from 'lucide-react';

// --- Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
      active 
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
        : 'text-slate-600 hover:bg-slate-100'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const Card = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm p-6 ${className}`}>
    {children}
  </div>
);

// --- Views ---

const Dashboard = ({ students, assessments, marks }: { students: Student[], assessments: Assessment[], marks: Mark[] }) => {
  const years: YearGroup[] = [7, 8, 9, 10, 11, 12, 13];
  
  const getSupportNeeded = () => {
    return marks.filter(m => {
      const g = m.grade.toLowerCase();
      return g === 'below' || g === 'significantly below' || g === '1' || g === '2';
    }).length;
  };

  const getPerformanceData = (year: YearGroup) => {
    const yearMarks = marks.filter(m => {
      const student = students.find(s => s.id === m.studentId);
      return student?.yearGroup === year;
    });
    
    const grades = getGradesForYear(year);
    return grades.map(g => ({
      name: g,
      count: yearMarks.filter(m => m.grade === g).length
    }));
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-indigo-100 text-sm font-medium">Total Students</p>
              <h3 className="text-3xl font-bold mt-1">{students.length}</h3>
            </div>
            <Users className="text-indigo-200" size={24} />
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-emerald-100 text-sm font-medium">Assessments</p>
              <h3 className="text-3xl font-bold mt-1">{assessments.length}</h3>
            </div>
            <BookOpen className="text-emerald-200" size={24} />
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-rose-500 to-rose-600 text-white">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-rose-100 text-sm font-medium">Support Needed</p>
              <h3 className="text-3xl font-bold mt-1">{getSupportNeeded()}</h3>
            </div>
            <AlertCircle className="text-rose-200" size={24} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <h4 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <BarChart3 size={20} className="text-indigo-600" />
            Year 7-9 Performance Distribution
          </h4>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getPerformanceData(7)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h4 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <GraduationCap size={20} className="text-indigo-600" />
            IGCSE (Year 10-11) Distribution
          </h4>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getPerformanceData(10)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};

const StudentsView = ({ students, onAdd, onBulkAdd }: { 
  students: Student[], 
  onAdd: (s: Omit<Student, 'id'>) => void,
  onBulkAdd: (ss: Omit<Student, 'id'>[]) => void 
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: '', yearGroup: 7 as YearGroup, class: '' });
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws) as any[];

        const newStudents: Omit<Student, 'id'>[] = data.map(row => ({
          name: row.Name || row.name || row['Student Name'] || '',
          yearGroup: (parseInt(row.Year || row.year || row['Year Group']) as YearGroup) || 7,
          class: (row.Class || row.class || row.Group || '').toString(),
          email: row.Email || row.email || ''
        })).filter(s => s.name);

        if (newStudents.length > 0) {
          onBulkAdd(newStudents);
          alert(`Successfully imported ${newStudents.length} students.`);
        } else {
          alert('No valid student data found in the Excel sheet. Please ensure columns are named "Name", "Year", and "Class".');
        }
      } catch (error) {
        console.error('Error parsing Excel:', error);
        alert('Error parsing Excel file. Please ensure it is a valid .xlsx or .xls file.');
      } finally {
        setIsUploading(false);
        e.target.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Student Directory</h2>
        <div className="flex gap-3">
          <label className="bg-white text-slate-600 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-slate-50 transition-colors cursor-pointer shadow-sm">
            <Upload size={20} /> 
            {isUploading ? 'Uploading...' : 'Upload Excel'}
            <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
          </label>
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
          >
            <Plus size={20} /> Add Student
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="border-indigo-100 bg-indigo-50/30">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <input 
                  placeholder="Student Name"
                  className="px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newStudent.name}
                  onChange={e => setNewStudent({...newStudent, name: e.target.value})}
                />
                <select 
                  className="px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newStudent.yearGroup}
                  onChange={e => setNewStudent({...newStudent, yearGroup: parseInt(e.target.value) as YearGroup})}
                >
                  {[7,8,9,10,11,12,13].map(y => <option key={y} value={y}>Year {y}</option>)}
                </select>
                <input 
                  placeholder="Class (e.g. 7A)"
                  className="px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newStudent.class}
                  onChange={e => setNewStudent({...newStudent, class: e.target.value})}
                />
                <div className="flex gap-2">
                  <button 
                    onClick={() => { onAdd(newStudent); setIsAdding(false); setNewStudent({name: '', yearGroup: 7, class: ''}); }}
                    className="flex-1 bg-indigo-600 text-white rounded-lg font-medium"
                  >
                    Save
                  </button>
                  <button 
                    onClick={() => setIsAdding(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="overflow-hidden p-0">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-bottom border-slate-100">
            <tr>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">Name</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">Year</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">Class</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map(student => (
              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-800">{student.name}</td>
                <td className="px-6 py-4 text-slate-600">Year {student.yearGroup}</td>
                <td className="px-6 py-4 text-slate-600">{student.class}</td>
                <td className="px-6 py-4">
                  <button className="text-indigo-600 hover:text-indigo-800 font-medium text-sm">View Profile</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

const MarksView = ({ students, assessments, marks, onSaveMark, onBulkSaveMarks }: { 
  students: Student[], 
  assessments: Assessment[], 
  marks: Mark[],
  onSaveMark: (m: Omit<Mark, 'id'>) => void,
  onBulkSaveMarks: (ms: Omit<Mark, 'id'>[]) => void
}) => {
  const { teacher } = useFirebase();
  const [selectedYear, setSelectedYear] = useState<YearGroup>(7);
  const [selectedAssessment, setSelectedAssessment] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [isUploading, setIsUploading] = useState(false);

  const filteredStudents = students.filter(s => 
    s.yearGroup === selectedYear && (selectedClass === 'All' || s.class === selectedClass)
  );

  const classes = ['All', ...new Set(students.filter(s => s.yearGroup === selectedYear).map(s => s.class))];
  const yearAssessments = assessments.filter(a => a.yearGroup === selectedYear);
  const currentAssessment = assessments.find(a => a.id === selectedAssessment);

  const calculateGrade = (score: number, assessment: Assessment) => {
    if (!assessment.gradeBoundaries || assessment.gradeBoundaries.length === 0) return '';
    const sorted = [...assessment.gradeBoundaries].sort((a, b) => b.minMark - a.minMark);
    const found = sorted.find(b => score >= b.minMark);
    return found ? found.grade : sorted[sorted.length - 1].grade;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedAssessment || !currentAssessment) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws) as any[];

        const newMarks: Omit<Mark, 'id'>[] = data.map(row => {
          const studentName = row.Name || row.name || row['Student Name'];
          const student = students.find(s => s.name.toLowerCase() === studentName?.toString().toLowerCase());
          
          if (!student) return null;

          const score = parseInt(row.Mark || row.mark || row.Score || row.score) || 0;
          const grade = row.Grade || row.grade || calculateGrade(score, currentAssessment);

          return {
            studentId: student.id,
            assessmentId: selectedAssessment,
            score,
            grade: grade.toString(),
            comment: (row.Comment || row.comment || '').toString(),
            teacherId: teacher?.id || '',
            createdAt: new Date().toISOString()
          };
        }).filter((m): m is NonNullable<typeof m> => m !== null);

        if (newMarks.length > 0) {
          onBulkSaveMarks(newMarks);
          alert(`Successfully imported ${newMarks.length} marks.`);
        } else {
          alert('No matching students found. Please ensure names in Excel match the student directory.');
        }
      } catch (error) {
        console.error('Error parsing Excel:', error);
        alert('Error parsing Excel file.');
      } finally {
        setIsUploading(false);
        e.target.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Mark Entry</h2>
        <div className="flex flex-wrap gap-3">
          {selectedAssessment && (
            <label className="bg-white text-slate-600 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-slate-50 transition-colors cursor-pointer shadow-sm">
              <Upload size={20} /> 
              {isUploading ? 'Uploading...' : 'Upload Marks'}
              <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
            </label>
          )}
          <select 
            className="px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedYear}
            onChange={e => {
              setSelectedYear(parseInt(e.target.value) as YearGroup);
              setSelectedAssessment('');
            }}
          >
            {[7,8,9,10,11,12,13].map(y => <option key={y} value={y}>Year {y}</option>)}
          </select>
          <select 
            className="px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
          >
            {classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select 
            className="px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
            value={selectedAssessment}
            onChange={e => setSelectedAssessment(e.target.value)}
          >
            <option value="">Select Assessment</option>
            {yearAssessments.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
        </div>
      </div>

      {!selectedAssessment ? (
        <Card className="flex flex-col items-center justify-center py-20 text-slate-400">
          <BookOpen size={48} className="mb-4 opacity-20" />
          <p>Please select an assessment to start entering marks</p>
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-bottom border-slate-100">
              <tr>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Student</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Score</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Grade</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Comment</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map(student => {
                const mark = marks.find(m => m.studentId === student.id && m.assessmentId === selectedAssessment);
                const grades = getGradesForYear(selectedYear);
                
                return (
                  <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{student.name}</div>
                      <div className="text-xs text-slate-400">{student.class}</div>
                    </td>
                    <td className="px-6 py-4">
                      <input 
                        type="number"
                        placeholder="Mark"
                        className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        value={mark?.score || ''}
                        onChange={e => {
                          const score = parseInt(e.target.value) || 0;
                          const grade = currentAssessment ? calculateGrade(score, currentAssessment) : (mark?.grade || '');
                          onSaveMark({
                            studentId: student.id,
                            assessmentId: selectedAssessment,
                            score,
                            grade,
                            teacherId: teacher?.id || '',
                            createdAt: mark?.createdAt || new Date().toISOString()
                          });
                        }}
                      />
                      {currentAssessment?.maxMark && (
                        <span className="ml-2 text-xs text-slate-400">/ {currentAssessment.maxMark}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <select 
                        className="px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        value={mark?.grade || ''}
                        onChange={e => onSaveMark({
                          studentId: student.id,
                          assessmentId: selectedAssessment,
                          score: mark?.score,
                          grade: e.target.value,
                          teacherId: teacher?.id || '',
                          createdAt: mark?.createdAt || new Date().toISOString()
                        })}
                      >
                        <option value="">Select Grade</option>
                        {grades.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <input 
                        placeholder="Add comment..."
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        value={mark?.comment || ''}
                        onChange={e => onSaveMark({
                          studentId: student.id,
                          assessmentId: selectedAssessment,
                          score: mark?.score,
                          grade: mark?.grade || '',
                          comment: e.target.value,
                          teacherId: teacher?.id || '',
                          createdAt: mark?.createdAt || new Date().toISOString()
                        })}
                      />
                    </td>
                    <td className="px-6 py-4">
                      {mark ? (
                        <span className="flex items-center gap-1 text-emerald-600 text-xs font-medium">
                          <CheckCircle2 size={14} /> Saved
                        </span>
                      ) : (
                        <span className="text-slate-300 text-xs font-medium">Pending</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};

const AssessmentsView = ({ assessments, onAdd, onUpdate }: { 
  assessments: Assessment[], 
  onAdd: (a: Omit<Assessment, 'id'>) => void,
  onUpdate: (id: string, a: Partial<Assessment>) => void
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newAssessment, setNewAssessment] = useState<Omit<Assessment, 'id'>>({ 
    title: '', 
    yearGroup: 7 as YearGroup, 
    date: format(new Date(), 'yyyy-MM-dd'),
    maxMark: 100,
    gradeBoundaries: []
  });

  const [editBoundaries, setEditBoundaries] = useState<GradeBoundary[]>([]);

  const handleStartEdit = (a: Assessment) => {
    setEditingId(a.id);
    const grades = getGradesForYear(a.yearGroup);
    const existing = a.gradeBoundaries || [];
    const full = grades.map(g => {
      const found = existing.find(eb => eb.grade === g);
      return found || { grade: g, minMark: 0 };
    });
    setEditBoundaries(full);
  };

  const handleSaveBoundaries = () => {
    if (editingId) {
      onUpdate(editingId, { gradeBoundaries: editBoundaries });
      setEditingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Assessments</h2>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
        >
          <Plus size={20} /> New Assessment
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card className="border-indigo-100 bg-indigo-50/30">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Title</label>
                  <input 
                    placeholder="Assessment Title"
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newAssessment.title}
                    onChange={e => setNewAssessment({...newAssessment, title: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Year Group</label>
                  <select 
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newAssessment.yearGroup}
                    onChange={e => setNewAssessment({...newAssessment, yearGroup: parseInt(e.target.value) as YearGroup})}
                  >
                    {[7,8,9,10,11,12,13].map(y => <option key={y} value={y}>Year {y}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Date</label>
                  <input 
                    type="date"
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newAssessment.date}
                    onChange={e => setNewAssessment({...newAssessment, date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Max Mark</label>
                  <input 
                    type="number"
                    placeholder="Max Mark"
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newAssessment.maxMark}
                    onChange={e => setNewAssessment({...newAssessment, maxMark: parseInt(e.target.value) || 0})}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button 
                  onClick={() => { onAdd(newAssessment); setIsAdding(false); }}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700"
                >
                  Create
                </button>
                <button 
                  onClick={() => setIsAdding(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assessments.map(assessment => (
          <div key={assessment.id}>
            <Card className="hover:border-indigo-200 transition-all group relative">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-indigo-50 text-indigo-600 px-2 py-1 rounded text-xs font-bold">
                  Year {assessment.yearGroup}
                </div>
                <p className="text-slate-400 text-xs">{format(new Date(assessment.date), 'MMM d, yyyy')}</p>
              </div>
              <h4 className="text-lg font-bold text-slate-800 mb-2">{assessment.title}</h4>
              <div className="text-xs text-slate-500 mb-4">Max Mark: {assessment.maxMark || 'N/A'}</div>
              
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-50">
                <button 
                  onClick={() => handleStartEdit(assessment)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider"
                >
                  Edit Boundaries
                </button>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-600 transition-colors" />
              </div>
            </Card>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {editingId && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100">
                <h3 className="text-xl font-bold text-slate-800">Grade Boundaries</h3>
                <p className="text-slate-500 text-sm">Set the minimum mark required for each grade.</p>
              </div>
              <div className="p-8 max-h-[60vh] overflow-y-auto space-y-4">
                {editBoundaries.map((eb, idx) => (
                  <div key={eb.grade} className="flex items-center justify-between gap-4">
                    <span className="font-bold text-slate-700 w-32">{eb.grade}</span>
                    <input 
                      type="number"
                      className="flex-1 px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
                      value={eb.minMark}
                      onChange={e => {
                        const newB = [...editBoundaries];
                        newB[idx] = { ...eb, minMark: parseInt(e.target.value) || 0 };
                        setEditBoundaries(newB);
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="p-8 bg-slate-50 flex gap-3">
                <button 
                  onClick={handleSaveBoundaries}
                  className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700"
                >
                  Save Boundaries
                </button>
                <button 
                  onClick={() => setEditingId(null)}
                  className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-200 rounded-xl"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Main App Content ---

function AppContent() {
  const { user, teacher, logout, login, loading } = useFirebase();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'students' | 'assessments' | 'marks'>('dashboard');
  
  const [students, setStudents] = useState<Student[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);

  useEffect(() => {
    const unsubStudents = onSnapshot(collection(db, 'students'), (snap) => {
      setStudents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)));
    });

    const unsubAssessments = onSnapshot(collection(db, 'assessments'), (snap) => {
      setAssessments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Assessment)));
    });

    const unsubMarks = onSnapshot(collection(db, 'marks'), (snap) => {
      setMarks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mark)));
    });

    return () => {
      unsubStudents();
      unsubAssessments();
      unsubMarks();
    };
  }, []);

  const handleAddStudent = async (student: Omit<Student, 'id'>) => {
    await addDoc(collection(db, 'students'), student);
  };

  const handleBulkAddStudents = async (newStudents: Omit<Student, 'id'>[]) => {
    for (const student of newStudents) {
      await addDoc(collection(db, 'students'), student);
    }
  };

  const handleAddAssessment = async (assessment: Omit<Assessment, 'id'>) => {
    await addDoc(collection(db, 'assessments'), assessment);
  };

  const handleUpdateAssessment = async (id: string, updates: Partial<Assessment>) => {
    await setDoc(doc(db, 'assessments', id), updates, { merge: true });
  };

  const handleSaveMark = async (mark: Omit<Mark, 'id'>) => {
    const markId = `${mark.studentId}_${mark.assessmentId}`;
    await setDoc(doc(db, 'marks', markId), mark);
  };

  const handleBulkSaveMarks = async (newMarks: Omit<Mark, 'id'>[]) => {
    for (const mark of newMarks) {
      const markId = `${mark.studentId}_${mark.assessmentId}`;
      await setDoc(doc(db, 'marks', markId), mark);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-100 flex flex-col p-6 fixed h-full">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="bg-indigo-600 p-2 rounded-xl text-white">
            <BarChart3 size={24} />
          </div>
          <h1 className="font-bold text-slate-800 text-xl tracking-tight leading-none">
            CS Dept<br/><span className="text-indigo-600 text-sm">Tracker</span>
          </h1>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={Users} 
            label="Students" 
            active={activeTab === 'students'} 
            onClick={() => setActiveTab('students')} 
          />
          <SidebarItem 
            icon={BookOpen} 
            label="Assessments" 
            active={activeTab === 'assessments'} 
            onClick={() => setActiveTab('assessments')} 
          />
          <SidebarItem 
            icon={GraduationCap} 
            label="Marks" 
            active={activeTab === 'marks'} 
            onClick={() => setActiveTab('marks')} 
          />
        </nav>

        <div className="pt-6 border-t border-slate-100">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full border-2 border-indigo-50 bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              CS
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-800 truncate">CS Department</p>
              <p className="text-xs text-slate-400 capitalize">Shared Access</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-10">
        <header className="mb-10 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-slate-800 capitalize">{activeTab}</h2>
            <p className="text-slate-400">Computer Science Department Tracker</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                placeholder="Search students..."
                className="pl-10 pr-4 py-2 bg-white rounded-xl border border-slate-100 outline-none focus:ring-2 focus:ring-indigo-500 w-64 shadow-sm"
              />
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'dashboard' && <Dashboard students={students} assessments={assessments} marks={marks} />}
            {activeTab === 'students' && <StudentsView students={students} onAdd={handleAddStudent} onBulkAdd={handleBulkAddStudents} />}
            {activeTab === 'assessments' && <AssessmentsView assessments={assessments} onAdd={handleAddAssessment} onUpdate={handleUpdateAssessment} />}
            {activeTab === 'marks' && <MarksView students={students} assessments={assessments} marks={marks} onSaveMark={handleSaveMark} onBulkSaveMarks={handleBulkSaveMarks} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <AppContent />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
