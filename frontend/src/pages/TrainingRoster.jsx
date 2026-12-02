import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { 
  GraduationCap, 
  Plus, 
  Users, 
  CheckCircle, 
  Clock, 
  Award, 
  BookOpen, 
  Search, 
  Filter, 
  X,
  Info,
  FileSpreadsheet,
  Download,
  Upload,
  AlertCircle,
  Trash2,
  Eye,
  User,
  Building2,
  MapPin,
  Briefcase,
  BarChart3,
  LayoutGrid,
  List,
  Edit3
} from 'lucide-react';

export const TrainingRoster = () => {
  const { t } = useLanguage();
  const [employees, setEmployees] = useState([]);
  const [courses, setCourses] = useState([]);
  const [nominations, setNominations] = useState([]);
  const [rosterSummary, setRosterSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters & View Mode
  const [categoryFilter, setCategoryFilter] = useState('');
  const [serviceStatusFilter, setServiceStatusFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [showVisualAnalytics, setShowVisualAnalytics] = useState(true);

  // Modals
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [isNomModalOpen, setIsNomModalOpen] = useState(false);
  const [selectedEmpForNom, setSelectedEmpForNom] = useState(null);
  const [sectionsList, setSectionsList] = useState([]);

  // 1-Click Full Employee Profile Modal
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const openEmployeeProfile = async (emp) => {
    setIsProfileModalOpen(true);
    setProfileLoading(true);
    setProfileData({ employee: emp, sections: [], nominations: [] });
    try {
      const data = await api.getEmployeeFullProfile(emp.id);
      setProfileData(data);
    } catch (err) {
      console.error("Failed to fetch full profile:", err);
    } finally {
      setProfileLoading(false);
    }
  };

  // Bulk Import state
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkError, setBulkError] = useState(null);
  const [clearExisting, setClearExisting] = useState(false);

  // Form states
  const DEFAULT_EMP_FORM = {
    emp_code: '',
    name_hi: '',
    name_en: '',
    designation: '',
    department: '',
    employee_category: 'A',
    mother_tongue: '',
    hindi_qualification: 'Matriculation',
    hindi_knowledge_level: 'पारंगत',
    service_status: 'Active',
    hq_serial_no: '',
    workshop_23: false,
    workshop_24: false,
    workshop_25_1: false,
    workshop_25_2: false,
    remarks: '',
    is_typist: false,
    is_stenographer: false
  };
  const [empForm, setEmpForm] = useState(DEFAULT_EMP_FORM);

  const [nomForm, setNomForm] = useState({
    course_id: '',
    status: 'Nominated',
    batch_number: '',
    training_center: 'केंद्रीय हिंदी प्रशिक्षण संस्थान (CHTI)',
    nomination_date: new Date().toISOString().split('T')[0]
  });

  const loadData = async () => {
    setLoading(true);
    try {
      let params = [];
      if (categoryFilter) params.push(`category=${categoryFilter}`);
      if (serviceStatusFilter) params.push(`service_status=${encodeURIComponent(serviceStatusFilter)}`);
      if (searchQuery) params.push(`search=${encodeURIComponent(searchQuery)}`);
      const qs = params.length ? `?${params.join('&')}` : '';

      const [empList, courseList, nomList, summary, secList] = await Promise.all([
        api.getEmployees(qs),
        api.getCourses(),
        api.getNominations(),
        api.getRosterSummary(),
        api.getSections('?is_active=true').catch(() => [])
      ]);
      setEmployees(empList);
      setCourses(courseList);
      setNominations(nomList);
      setRosterSummary(summary);
      setSectionsList(secList || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, serviceStatusFilter]);

  const handleServiceStatusChange = async (empId, newStatus) => {
    try {
      const updated = await api.updateEmployeeServiceStatus(empId, { service_status: newStatus });
      setEmployees(prev => prev.map(e => (e.id === empId ? { ...e, service_status: updated.service_status } : e)));
      if (profileData?.employee?.id === empId) {
        setProfileData(prev => ({ ...prev, employee: { ...prev.employee, service_status: updated.service_status } }));
      }
      const summary = await api.getRosterSummary();
      setRosterSummary(summary);
    } catch (err) {
      alert('सेवा स्थिति बदलने में त्रुटि: ' + err.message);
    }
  };

  const openAddEmpModal = () => {
    setEditingEmp(null);
    setEmpForm(DEFAULT_EMP_FORM);
    setIsEmpModalOpen(true);
  };

  const openEditEmpModal = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      emp_code: emp.emp_code || '',
      name_hi: emp.name_hi || '',
      name_en: emp.name_en || '',
      designation: emp.designation || '',
      department: emp.department || '',
      employee_category: emp.employee_category || 'A',
      mother_tongue: emp.mother_tongue || '',
      hindi_qualification: emp.hindi_qualification || 'Matriculation',
      hindi_knowledge_level: emp.hindi_knowledge_level || 'पारंगत',
      service_status: emp.service_status || 'Active',
      hq_serial_no: emp.hq_serial_no ?? '',
      workshop_23: !!emp.workshop_23,
      workshop_24: !!emp.workshop_24,
      workshop_25_1: !!emp.workshop_25_1,
      workshop_25_2: !!emp.workshop_25_2,
      remarks: emp.remarks || '',
      is_typist: !!emp.is_typist,
      is_stenographer: !!emp.is_stenographer
    });
    setIsEmpModalOpen(true);
  };

  const handleSaveEmp = async (e) => {
    e.preventDefault();
    const payload = {
      ...empForm,
      hq_serial_no: empForm.hq_serial_no === '' || empForm.hq_serial_no === null ? null : parseInt(empForm.hq_serial_no, 10),
      remarks: empForm.remarks?.trim() || null
    };
    try {
      if (editingEmp) {
        const { emp_code, ...updatePayload } = payload;
        const updated = await api.updateEmployee(editingEmp.id, updatePayload);
        if (profileData?.employee?.id === editingEmp.id) {
          setProfileData(prev => ({ ...prev, employee: updated }));
        }
      } else {
        await api.createEmployee(payload);
      }
      setIsEmpModalOpen(false);
      setEditingEmp(null);
      setEmpForm(DEFAULT_EMP_FORM);
      loadData();
    } catch (err) {
      alert((editingEmp ? "कर्मचारी विवरण अपडेट करने में त्रुटि: " : "कर्मचारी जोड़ने में त्रुटि: ") + err.message);
    }
  };

  const handleCreateNomination = async (e) => {
    e.preventDefault();
    if (!selectedEmpForNom || !nomForm.course_id) return;
    try {
      await api.createNomination({
        employee_id: selectedEmpForNom.id,
        course_id: parseInt(nomForm.course_id),
        ...nomForm
      });
      setIsNomModalOpen(false);
      setSelectedEmpForNom(null);
      loadData();
    } catch (err) {
      alert("नामांकन दर्ज करने में त्रुटि: " + err.message);
    }
  };

  const openNominationModal = (emp) => {
    setSelectedEmpForNom(emp);
    // Auto-select course based on Presidential rules
    let defaultCourseId = courses[0]?.id;
    if (emp.employee_category === 'D') {
      const prabodh = courses.find(c => c.course_code === 'PRABODH');
      if (prabodh) defaultCourseId = prabodh.id;
    } else if (emp.employee_category === 'C') {
      const praveen = courses.find(c => c.course_code === 'PRAVEEN');
      if (praveen) defaultCourseId = praveen.id;
    } else if (emp.employee_category === 'B') {
      const pragya = courses.find(c => c.course_code === 'PRAGYA');
      if (pragya) defaultCourseId = pragya.id;
    } else if (emp.is_typist) {
      const typ = courses.find(c => c.course_code === 'TYPING');
      if (typ) defaultCourseId = typ.id;
    }
    setNomForm(prev => ({ ...prev, course_id: defaultCourseId }));
    setIsNomModalOpen(true);
  };

  const handleBulkImport = async (e) => {
    e.preventDefault();
    if (!bulkFile) {
      setBulkError("कृपया एक्सेल (.xlsx) अथवा सीएसवी (.csv) फाइल चुनें");
      return;
    }
    setBulkLoading(true);
    setBulkError(null);
    setBulkResult(null);

    const formData = new FormData();
    formData.append('file', bulkFile);
    formData.append('clear_existing', clearExisting ? 'true' : 'false');

    try {
      const res = await api.bulkImportEmployees(formData);
      setBulkResult(res);
      loadData();
    } catch (err) {
      setBulkError(err.message || "इम्पोर्ट में त्रुटि उत्पन्न हुई");
    } finally {
      setBulkLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("चेतावनी: क्या आप वाकई पूरे रोस्टर डेटा (सभी कर्मचारियों और उनके नामांकनों) को पूरी तरह साफ़ करना चाहते हैं? यह क्रिया वापस नहीं की जा सकती।")) {
      return;
    }
    try {
      const res = await api.clearRosterData();
      alert(res.message);
      loadData();
    } catch (err) {
      alert("डेटा साफ़ करने में त्रुटि: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-rajbhasha-navy" />
            <span>हिंदी शिक्षण योजना - रोस्टर प्रबंधन (Training Roster)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            राष्ट्रपति के आदेशों के अनुसार कर्मचारियों का वर्गीकरण (क, ख, ग, घ वर्ग) तथा प्रबोध, प्रवीण, प्राज्ञ व टंकण/आशुलिपि रोस्टर।
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={handleClearAll}
            className="flex items-center space-x-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-medium px-3 py-2 rounded-lg text-xs shadow-sm transition"
            title="मौजूदा सभी कर्मचारियों और नामांकनों का डेटा पूरी तरह साफ़ करें"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
            <span>रोस्टर साफ़ करें</span>
          </button>

          <button
            onClick={() => {
              setBulkFile(null);
              setBulkResult(null);
              setBulkError(null);
              setClearExisting(false);
              setIsBulkModalOpen(true);
            }}
            className="flex items-center space-x-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-medium px-3.5 py-2 rounded-lg text-xs shadow transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>एक्सेल से बल्क इम्पोर्ट (Excel Import)</span>
          </button>

          <button
            onClick={openAddEmpModal}
            className="flex items-center space-x-1.5 bg-rajbhasha-navy hover:bg-slate-800 text-white font-medium px-3.5 py-2 rounded-lg text-xs shadow transition"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>नया कर्मचारी जोड़ें</span>
          </button>
        </div>
      </div>

      {/* Presidential Order Rule Guide Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start space-x-3">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-amber-950">राष्ट्रपति के आदेशों के तहत हिंदी प्रशिक्षण हेतु कर्मचारी श्रेणियां:</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 pt-1 text-[11px]">
            <div className="bg-white/80 p-2 rounded border border-amber-200">
              <span className="font-bold block text-slate-800">क वर्ग (Category A):</span>
              मातृभाषा हिंदी / मैट्रिक हिंदी माध्यम। (भाषा प्रशिक्षण से छूट प्राप्त)
            </div>
            <div className="bg-white/80 p-2 rounded border border-amber-200">
              <span className="font-bold block text-slate-800">ख वर्ग (Category B):</span>
              उर्दू, पंजाबी, कश्मीरी आदि। (प्राज्ञ प्रशिक्षण आवश्यक)
            </div>
            <div className="bg-white/80 p-2 rounded border border-amber-200">
              <span className="font-bold block text-slate-800">ग वर्ग (Category C):</span>
              मराठी, गुजराती, बंगाली, उड़िया, असमिया। (प्रवीण व प्राज्ञ आवश्यक)
            </div>
            <div className="bg-white/80 p-2 rounded border border-amber-200">
              <span className="font-bold block text-slate-800">घ वर्ग (Category D):</span>
              दक्षिण भारतीय व अन्य भाषाएं। (प्रबोध, प्रवीण एवं प्राज्ञ आवश्यक)
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPI Badges */}
      {rosterSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[11px] text-slate-400 block uppercase font-semibold">कुल कर्मचारी</span>
            <span className="text-xl font-bold text-slate-800">{rosterSummary.total_employees}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[11px] text-slate-400 block uppercase font-semibold">प्रशिक्षणाधीन (Under Training)</span>
            <span className="text-xl font-bold text-blue-600">{rosterSummary.nomination_stats?.under_training || 0}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[11px] text-slate-400 block uppercase font-semibold">उत्तीर्ण (Passed)</span>
            <span className="text-xl font-bold text-emerald-600">{rosterSummary.nomination_stats?.passed || 0}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-[11px] text-slate-400 block uppercase font-semibold">प्रशिक्षण योग्य (ख, ग, घ)</span>
            <span className="text-xl font-bold text-amber-600">
              {(rosterSummary.by_category?.B || 0) + (rosterSummary.by_category?.C || 0) + (rosterSummary.by_category?.D || 0)}
            </span>
          </div>
        </div>
      )}

      {/* Visual Representation of Officials (Analytics & Breakdown) */}
      {employees.length > 0 && (() => {
        const total = employees.length;
        const levelCounts = {
          'पारंगत': employees.filter(e => e.hindi_knowledge_level === 'पारंगत').length,
          'प्रवीणता': employees.filter(e => e.hindi_knowledge_level === 'प्रवीणता').length,
          'कार्यसाधक': employees.filter(e => e.hindi_knowledge_level === 'कार्यसाधक').length,
        };
        const locMap = {};
        const desigMap = {};
        employees.forEach(e => {
          const loc = (e.department || 'अन्य').trim();
          locMap[loc] = (locMap[loc] || 0) + 1;
          const des = (e.designation || 'अन्य').trim();
          desigMap[des] = (desigMap[des] || 0) + 1;
        });
        const topLocations = Object.entries(locMap).sort((a, b) => b[1] - a[1]);
        const topDesigs = Object.entries(desigMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
        const maxLoc = topLocations[0]?.[1] || 1;
        const maxDesig = topDesigs[0]?.[1] || 1;

        return (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-rajbhasha-navy" />
                <span className="font-bold text-xs text-slate-800">
                  कार्मिकों का विज़ुअल विश्लेषण (Visual Officials Representation — {total} कार्मिक)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowVisualAnalytics(!showVisualAnalytics)}
                className="text-[11px] text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
              >
                {showVisualAnalytics ? 'छुपाएं ▲' : 'दिखाएं ▼'}
              </button>
            </div>

            {showVisualAnalytics && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-1">
                {/* 1. Proficiency Level Stacked Bar */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="text-[11px] font-bold text-slate-700">हिंदी स्तर वितरण (Level Breakdown)</div>
                  <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-200">
                    <div
                      style={{ width: `${(levelCounts['पारंगत'] / total) * 100}%` }}
                      className="bg-emerald-500 transition-all"
                      title={`पारंगत: ${levelCounts['पारंगत']}`}
                    />
                    <div
                      style={{ width: `${(levelCounts['प्रवीणता'] / total) * 100}%` }}
                      className="bg-indigo-500 transition-all"
                      title={`प्रवीणता: ${levelCounts['प्रवीणता']}`}
                    />
                    <div
                      style={{ width: `${(levelCounts['कार्यसाधक'] / total) * 100}%` }}
                      className="bg-amber-500 transition-all"
                      title={`कार्यसाधक: ${levelCounts['कार्यसाधक']}`}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {[
                      { key: 'पारंगत', dot: 'bg-emerald-500', ring: 'border-emerald-400 bg-emerald-50' },
                      { key: 'प्रवीणता', dot: 'bg-indigo-500', ring: 'border-indigo-400 bg-indigo-50' },
                      { key: 'कार्यसाधक', dot: 'bg-amber-500', ring: 'border-amber-400 bg-amber-50' },
                    ].map(item => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setLevelFilter(levelFilter === item.key ? '' : item.key)}
                        className={`p-1.5 rounded border text-left transition cursor-pointer ${
                          levelFilter === item.key ? item.ring : 'bg-white border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center space-x-1">
                          <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                          <span className="text-[10px] font-semibold text-slate-700">{item.key}</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">{levelCounts[item.key]}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Location-wise Visual Bars */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">स्थान-वार कार्मिक (Station-wise)</span>
                    {locationFilter && (
                      <button
                        type="button"
                        onClick={() => setLocationFilter('')}
                        className="text-[10px] text-indigo-600 hover:underline cursor-pointer"
                      >
                        सभी दिखाएं
                      </button>
                    )}
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                    {topLocations.map(([loc, cnt]) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setLocationFilter(locationFilter === loc ? '' : loc)}
                        className={`w-full flex items-center gap-2 text-left rounded px-1 py-0.5 transition cursor-pointer ${
                          locationFilter === loc ? 'bg-indigo-100/80' : 'hover:bg-slate-200/60'
                        }`}
                      >
                        <span className="text-[10.5px] font-medium text-slate-700 w-24 truncate">{loc}</span>
                        <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-rajbhasha-navy rounded-full"
                            style={{ width: `${(cnt / maxLoc) * 100}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] font-mono font-bold text-slate-800 w-6 text-right">{cnt}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Designation-wise Visual Bars */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-700">प्रमुख पदनाम संरचना (Designations)</div>
                  <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                    {topDesigs.map(([des, cnt]) => (
                      <div key={des} className="flex items-center gap-2">
                        <span className="text-[10px] font-medium text-slate-700 w-28 truncate" title={des}>{des}</span>
                        <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full"
                            style={{ width: `${(cnt / maxDesig) * 100}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] font-mono font-bold text-slate-800 w-6 text-right">{cnt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        
        <div className="flex items-center space-x-2 w-full md:w-80">
          <div className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="कर्मचारी का नाम, कोड या पदनाम से खोजें..."
              className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
          </div>
          <button onClick={loadData} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-medium">
            खोजें
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <span className="text-slate-500 font-medium">सेवा स्थिति:</span>
            <select
              value={serviceStatusFilter}
              onChange={(e) => setServiceStatusFilter(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none"
            >
              <option value="">सभी ({rosterSummary?.total_employees || 149})</option>
              <option value="Active">कार्यरत (Active - {rosterSummary?.by_service_status?.Active ?? 0})</option>
              <option value="On Deputation">प्रतिनियुक्ति पर (On Deputation - {rosterSummary?.by_service_status?.['On Deputation'] ?? 0})</option>
              <option value="Retired">सेवानिवृत्त (Retired - {rosterSummary?.by_service_status?.Retired ?? 0})</option>
              <option value="Transferred">स्थानांतरित (Transferred - {rosterSummary?.by_service_status?.Transferred ?? 0})</option>
              <option value="Technically Resigned">तकनीकी त्यागपत्र (Technically Resigned - {rosterSummary?.by_service_status?.['Technically Resigned'] ?? 0})</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-500 font-medium">कर्मचारी वर्ग (Category):</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none"
            >
              <option value="">सभी वर्ग (All Categories)</option>
              <option value="A">क वर्ग (Category A - Exempted)</option>
              <option value="B">ख वर्ग (Category B)</option>
              <option value="C">ग वर्ग (Category C)</option>
              <option value="D">घ वर्ग (Category D)</option>
            </select>
          </div>

          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center space-x-1 cursor-pointer transition ${
                viewMode === 'cards' ? 'bg-rajbhasha-navy text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="विज़ुअल कार्ड दृश्य"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>विज़ुअल कार्ड्स</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center space-x-1 cursor-pointer transition ${
                viewMode === 'table' ? 'bg-rajbhasha-navy text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="तालिका दृश्य"
            >
              <List className="w-3.5 h-3.5" />
              <span>सूची तालिका</span>
            </button>
          </div>
        </div>

      </div>

      {/* Visual Cards Grid OR Table */}
      {(() => {
        const displayedEmployees = employees.filter(emp => {
          if (locationFilter && (emp.department || '').trim() !== locationFilter) return false;
          if (levelFilter && (emp.hindi_knowledge_level || '') !== levelFilter) return false;
          return true;
        });

        if (viewMode === 'cards') {
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {loading ? (
                <div className="col-span-full py-10 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                  रोस्टर डेटा लोड हो रहा है...
                </div>
              ) : displayedEmployees.length === 0 ? (
                <div className="col-span-full py-10 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                  कोई कर्मचारी रिकॉर्ड नहीं मिला
                </div>
              ) : (
                displayedEmployees.map((emp) => {
                  const initials = (emp.name_hi || 'क')
                    .replace(/^(श्रीमती|श्री|कु\.|सुश्री)\s*/g, '')
                    .trim()
                    .slice(0, 2);
                  const st = emp.service_status || 'Active';
                  const stCls =
                    st === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : st === 'On Deputation'
                      ? 'bg-purple-50 text-purple-800 border-purple-200'
                      : st === 'Retired'
                      ? 'bg-slate-200 text-slate-700 border-slate-300'
                      : st === 'Technically Resigned'
                      ? 'bg-rose-50 text-rose-800 border-rose-300'
                      : 'bg-orange-50 text-orange-800 border-orange-200';
                  const avatarCls =
                    emp.employee_category === 'A'
                      ? 'bg-slate-800 text-amber-300'
                      : emp.employee_category === 'B'
                      ? 'bg-blue-700 text-white'
                      : emp.employee_category === 'C'
                      ? 'bg-amber-600 text-white'
                      : 'bg-rose-700 text-white';

                  return (
                    <div
                      key={emp.id}
                      className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs hover:shadow-md hover:border-amber-300 transition flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-full ${avatarCls} flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs`}>
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openEmployeeProfile(emp)}
                              className="font-bold text-slate-900 hover:text-rajbhasha-navy hover:underline font-devanagari text-xs truncate block text-left cursor-pointer"
                            >
                              {emp.name_hi}
                            </button>
                            <div className="text-[10.5px] text-slate-500 truncate">{emp.designation}</div>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded shrink-0">
                          #{emp.emp_code}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 text-[10px]">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          📍 {emp.department}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                          {emp.hindi_knowledge_level}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                          {emp.employee_category} वर्ग • {emp.mother_tongue || '-'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100">
                        <select
                          value={st}
                          onChange={(e) => handleServiceStatusChange(emp.id, e.target.value)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer focus:outline-none ${stCls}`}
                        >
                          <option value="Active">कार्यरत</option>
                          <option value="On Deputation">प्रतिनियुक्ति पर</option>
                          <option value="Retired">सेवानिवृत्त</option>
                          <option value="Transferred">स्थानांतरित</option>
                          <option value="Technically Resigned">तकनीकी त्यागपत्र</option>
                        </select>

                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => openEditEmpModal(emp)}
                            className="text-[10.5px] bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 border border-slate-200 font-semibold px-1.5 py-0.5 rounded inline-flex items-center cursor-pointer"
                            title="विवरण संशोधित करें (Edit Particulars)"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEmployeeProfile(emp)}
                            className="text-[10.5px] bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-semibold px-2 py-0.5 rounded inline-flex items-center space-x-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>विवरण</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        }

        return (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">क्र.सं. / क्रमांक</th>
                <th className="px-4 py-3">नाम (हिंदी / English)</th>
                <th className="px-4 py-3">पदनाम एवं स्थान</th>
                <th className="px-4 py-3">वर्ग (Category)</th>
                <th className="px-4 py-3">मातृभाषा</th>
                <th className="px-4 py-3">स्तर (Level)</th>
                <th className="px-4 py-3">सेवा स्थिति (Status)</th>
                <th className="px-4 py-3">कार्यशाला / टिप्पणी</th>
                <th className="px-4 py-3 text-right">कार्रवाई</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">रोस्टर डेटा लोड हो रहा है...</td>
                </tr>
              ) : displayedEmployees.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">कोई कर्मचारी रिकॉर्ड नहीं मिला</td>
                </tr>
              ) : (
                displayedEmployees.map((emp) => {
                  const lvl = emp.hindi_knowledge_level || 'Proficient';
                  const lvlBadge =
                    lvl === 'पारंगत'
                      ? { cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200', text: 'पारंगत' }
                      : lvl === 'प्रवीणता'
                      ? { cls: 'bg-indigo-50 text-indigo-700 border border-indigo-200', text: 'प्रवीणता' }
                      : lvl === 'कार्यसाधक'
                      ? { cls: 'bg-amber-50 text-amber-800 border border-amber-200', text: 'कार्यसाधक' }
                      : lvl === 'Proficient'
                      ? { cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200', text: 'कार्यसाधक ज्ञान' }
                      : lvl === 'Working'
                      ? { cls: 'bg-blue-50 text-blue-700 border border-blue-200', text: 'कामकाजी ज्ञान' }
                      : { cls: 'bg-rose-50 text-rose-700 border border-rose-200', text: 'अपेक्षित' };
                  const catLabel =
                    emp.employee_category === 'A'
                      ? 'क वर्ग (A)'
                      : emp.employee_category === 'B'
                      ? 'ख वर्ग (B)'
                      : emp.employee_category === 'C'
                      ? 'ग वर्ग (C)'
                      : 'घ वर्ग (D)';

                  return (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      <div>{emp.emp_code}</div>
                      {emp.hq_serial_no ? (
                        <div className="text-[10px] text-slate-400">क्र. {emp.hq_serial_no}</div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openEmployeeProfile(emp)}
                        className="text-left group cursor-pointer"
                        title="एक क्लिक में संपूर्ण विवरण देखें"
                      >
                        <div className="font-bold text-slate-900 group-hover:text-rajbhasha-navy group-hover:underline font-devanagari">
                          {emp.name_hi}
                        </div>
                        <div className="text-[11px] text-slate-400">{emp.name_en}</div>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{emp.designation}</div>
                      <div className="text-[11px] text-slate-400">{emp.department}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        emp.employee_category === 'A'
                          ? 'bg-slate-100 text-slate-700'
                          : emp.employee_category === 'B'
                          ? 'bg-blue-100 text-blue-800'
                          : emp.employee_category === 'C'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {catLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">{emp.mother_tongue || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[10.5px] font-semibold ${lvlBadge.cls}`}>
                        {lvlBadge.text}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={emp.service_status || 'Active'}
                        onChange={(e) => handleServiceStatusChange(emp.id, e.target.value)}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-bold border cursor-pointer focus:outline-none ${
                          (emp.service_status || 'Active') === 'Active'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : emp.service_status === 'On Deputation'
                            ? 'bg-purple-50 text-purple-800 border-purple-300'
                            : emp.service_status === 'Retired'
                            ? 'bg-slate-200 text-slate-800 border-slate-300'
                            : emp.service_status === 'Technically Resigned'
                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                            : 'bg-orange-50 text-orange-800 border-orange-300'
                        }`}
                        title="सेवा स्थिति बदलें (Active / On Deputation / Retired / Transferred / Technically Resigned)"
                      >
                        <option value="Active">कार्यरत (Active)</option>
                        <option value="On Deputation">प्रतिनियुक्ति पर (Deputation)</option>
                        <option value="Retired">सेवानिवृत्त (Retired)</option>
                        <option value="Transferred">स्थानांतरित (Transferred)</option>
                        <option value="Technically Resigned">तकनीकी त्यागपत्र (Tech. Resigned)</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-[10.5px]">
                      <div className="flex flex-wrap gap-1">
                        {emp.workshop_23 ? <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-medium">का.23</span> : null}
                        {emp.workshop_24 ? <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-medium">का.24</span> : null}
                        {emp.workshop_25_1 ? <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-medium">का.25(1)</span> : null}
                        {emp.workshop_25_2 ? <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-medium">का.25(2)</span> : null}
                        {emp.is_typist ? <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">टंकक</span> : null}
                        {emp.is_stenographer ? <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">स्टेनो</span> : null}
                        {emp.remarks ? <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-semibold">{emp.remarks}</span> : null}
                        {!emp.workshop_23 && !emp.workshop_24 && !emp.workshop_25_1 && !emp.workshop_25_2 && !emp.is_typist && !emp.is_stenographer && !emp.remarks ? (
                          <span className="text-slate-400">-</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openEditEmpModal(emp)}
                          className="text-xs bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 border border-slate-200 font-semibold px-2 py-1 rounded shadow-2xs inline-flex items-center space-x-1 cursor-pointer transition"
                          title="कार्मिक का विवरण संशोधित करें (Edit Particulars)"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>संशोधित करें</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEmployeeProfile(emp)}
                          className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-semibold px-2.5 py-1 rounded shadow-2xs inline-flex items-center space-x-1 cursor-pointer transition"
                          title="एक क्लिक में कर्मचारी का संपूर्ण विवरण देखें"
                        >
                          <Eye className="w-3.5 h-3.5 text-indigo-600" />
                          <span>संपूर्ण विवरण</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openNominationModal(emp)}
                          className="text-xs bg-rajbhasha-navy hover:bg-slate-800 text-white font-medium px-2.5 py-1 rounded shadow cursor-pointer transition"
                        >
                          नामित करें
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
        );
      })()}

      {/* Modal: Register / Edit Employee */}
      {isEmpModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col text-xs">
            <div className="bg-rajbhasha-navy text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-rajbhasha-saffron shrink-0">
              <h3 className="font-bold text-sm">
                {editingEmp ? `कार्मिक विवरण संशोधित करें — ${editingEmp.name_hi}` : 'नया कर्मचारी विवरण दर्ज करें'}
              </h3>
              <button onClick={() => setIsEmpModalOpen(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmp} className="p-5 space-y-3 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">क्र.सं. (Emp Code): *</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingEmp}
                    value={empForm.emp_code}
                    onChange={(e) => setEmpForm({...empForm, emp_code: e.target.value})}
                    placeholder="उदा. EMP-1006"
                    className="w-full p-2 border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">क्रमांक (HQ Serial No.):</label>
                  <input
                    type="number"
                    value={empForm.hq_serial_no}
                    onChange={(e) => setEmpForm({...empForm, hq_serial_no: e.target.value})}
                    placeholder="उदा. 14"
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">सेवा स्थिति (Service Status):</label>
                  <select
                    value={empForm.service_status}
                    onChange={(e) => setEmpForm({...empForm, service_status: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Active">कार्यरत (Active)</option>
                    <option value="On Deputation">प्रतिनियुक्ति पर (On Deputation)</option>
                    <option value="Retired">सेवानिवृत्त (Retired)</option>
                    <option value="Transferred">स्थानांतरित (Transferred)</option>
                    <option value="Technically Resigned">तकनीकी त्यागपत्र (Tech. Resigned)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">नाम (हिंदी में): *</label>
                  <input
                    type="text"
                    required
                    value={empForm.name_hi}
                    onChange={(e) => setEmpForm({...empForm, name_hi: e.target.value})}
                    placeholder="उदा. अमित कुमार"
                    className="w-full p-2 border border-slate-300 rounded-lg font-devanagari"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Name (English): *</label>
                  <input
                    type="text"
                    required
                    value={empForm.name_en}
                    onChange={(e) => setEmpForm({...empForm, name_en: e.target.value})}
                    placeholder="e.g. Amit Kumar"
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">पदनाम (Designation): *</label>
                  <input
                    type="text"
                    required
                    value={empForm.designation}
                    onChange={(e) => setEmpForm({...empForm, designation: e.target.value})}
                    placeholder="उदा. वरिष्ठ लेखापरीक्षक"
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">स्थान / अनुभाग (Location / Section): *</label>
                  <input
                    type="text"
                    required
                    list="employee-sections-list"
                    value={empForm.department}
                    onChange={(e) => setEmpForm({...empForm, department: e.target.value})}
                    placeholder="उदा. चर्चगेट, अहमदाबाद"
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                  <datalist id="employee-sections-list">
                    {sectionsList.map(s => (
                      <option key={s.id} value={s.name_hi}>{s.name_en ? `${s.name_en} (${s.section_code || ''})` : ''}</option>
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">मातृभाषा (Mother Tongue):</label>
                  <input
                    type="text"
                    value={empForm.mother_tongue}
                    onChange={(e) => setEmpForm({...empForm, mother_tongue: e.target.value})}
                    placeholder="उदा. मराठी, हिंदी"
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">वर्ग (Category): *</label>
                  <select
                    value={empForm.employee_category}
                    onChange={(e) => setEmpForm({...empForm, employee_category: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="A">क वर्ग (Category A)</option>
                    <option value="B">ख वर्ग (Category B)</option>
                    <option value="C">ग वर्ग (Category C)</option>
                    <option value="D">घ वर्ग (Category D)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">हिंदी ज्ञान स्तर (Level):</label>
                  <select
                    value={empForm.hindi_knowledge_level}
                    onChange={(e) => setEmpForm({...empForm, hindi_knowledge_level: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="पारंगत">पारंगत</option>
                    <option value="प्रवीणता">प्रवीणता</option>
                    <option value="कार्यसाधक">कार्यसाधक</option>
                    <option value="Proficient">कार्यसाधक ज्ञान (Proficient)</option>
                    <option value="Working">कामकाजी ज्ञान (Working)</option>
                    <option value="None">अपेक्षित (None)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">टिप्पणी (Remarks):</label>
                <input
                  type="text"
                  value={empForm.remarks}
                  onChange={(e) => setEmpForm({...empForm, remarks: e.target.value})}
                  placeholder="उदा. प्रस्तावित"
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
                <span className="block font-semibold text-slate-700 text-[11px]">कार्यशाला उपस्थिति एवं विशेष योग्यता:</span>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input type="checkbox" checked={empForm.workshop_23} onChange={(e) => setEmpForm({...empForm, workshop_23: e.target.checked})} className="rounded border-slate-300" />
                    <span>कार्यशाला 23</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input type="checkbox" checked={empForm.workshop_24} onChange={(e) => setEmpForm({...empForm, workshop_24: e.target.checked})} className="rounded border-slate-300" />
                    <span>कार्यशाला 24</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input type="checkbox" checked={empForm.workshop_25_1} onChange={(e) => setEmpForm({...empForm, workshop_25_1: e.target.checked})} className="rounded border-slate-300" />
                    <span>कार्यशाला 25 (1)</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input type="checkbox" checked={empForm.workshop_25_2} onChange={(e) => setEmpForm({...empForm, workshop_25_2: e.target.checked})} className="rounded border-slate-300" />
                    <span>कार्यशाला 25 (2)</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input type="checkbox" checked={empForm.is_typist} onChange={(e) => setEmpForm({...empForm, is_typist: e.target.checked})} className="rounded border-slate-300" />
                    <span>टंकक (Typist)</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input type="checkbox" checked={empForm.is_stenographer} onChange={(e) => setEmpForm({...empForm, is_stenographer: e.target.checked})} className="rounded border-slate-300" />
                    <span>आशुलिपिक (Steno)</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEmpModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rajbhasha-navy text-white rounded-lg hover:bg-slate-800 font-medium cursor-pointer"
                >
                  {editingEmp ? 'परिवर्तन सुरक्षित करें (Save)' : 'सुरक्षित करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Nominate for Training */}
      {isNomModalOpen && selectedEmpForNom && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden text-xs">
            <div className="bg-rajbhasha-navy text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-rajbhasha-saffron">
              <h3 className="font-bold text-sm">हिंदी प्रशिक्षण हेतु नामांकन (Nomination)</h3>
              <button onClick={() => setIsNomModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNomination} className="p-5 space-y-3">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="font-bold text-slate-900 font-devanagari">{selectedEmpForNom.name_hi} ({selectedEmpForNom.emp_code})</div>
                <div className="text-[11px] text-slate-500">{selectedEmpForNom.designation} | वर्ग: {selectedEmpForNom.employee_category}</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">पाठ्यक्रम चुनें (Select Course): *</label>
                <select
                  required
                  value={nomForm.course_id}
                  onChange={(e) => setNomForm({...nomForm, course_id: e.target.value})}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_hi} ({c.name_en})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">बैच संख्या / सत्र (Batch Number):</label>
                <input
                  type="text"
                  value={nomForm.batch_number}
                  onChange={(e) => setNomForm({...nomForm, batch_number: e.target.value})}
                  placeholder="उदा. CHTI/2026/बैच-1"
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">प्रशिक्षण केंद्र (Training Center):</label>
                <input
                  type="text"
                  value={nomForm.training_center}
                  onChange={(e) => setNomForm({...nomForm, training_center: e.target.value})}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">प्रारंभिक स्थिति (Status):</label>
                <select
                  value={nomForm.status}
                  onChange={(e) => setNomForm({...nomForm, status: e.target.value})}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Nominated">नामित (Nominated)</option>
                  <option value="Under Training">प्रशिक्षणाधीन (Under Training)</option>
                  <option value="Passed">उत्तीर्ण (Passed)</option>
                  <option value="Exempted">छूट प्राप्त (Exempted)</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end space-x-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNomModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rajbhasha-navy text-white rounded-lg hover:bg-slate-800 font-medium"
                >
                  नामांकन दर्ज करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Bulk Import from Excel/CSV */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden text-xs">
            <div className="bg-rajbhasha-navy text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-rajbhasha-saffron">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm">एक्सेल फाइल से एक साथ कई कर्मचारी जोड़ें</h3>
              </div>
              <button onClick={() => setIsBulkModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              
              {/* Step 1: Download Template */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-slate-900 block text-xs">चरण 1: मानक एक्सेल टेम्पलेट डाउनलोड करें</span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    इसमें आवश्यक कॉलम (कोड, हिंदी नाम, अंग्रेजी नाम, पदनाम, विभाग, वर्ग क/ख/ग/घ) तथा नमूना डेटा सम्मिलित है।
                  </span>
                </div>
                <a
                  href="/api/training/employees/template"
                  download="rajbhasha_employee_roster_template.xlsx"
                  className="flex items-center space-x-1.5 bg-rajbhasha-navy hover:bg-slate-800 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>टेम्पलेट डाउनलोड</span>
                </a>
              </div>

              {/* Step 2: Upload File */}
              <form onSubmit={handleBulkImport} className="space-y-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    चरण 2: भरी हुई एक्सेल (.xlsx) या सीएसवी (.csv) फाइल चुनें:
                  </label>
                  <input
                    type="file"
                    required
                    accept=".xlsx, .xls, .csv"
                    onChange={(e) => {
                      setBulkFile(e.target.files[0]);
                      setBulkResult(null);
                      setBulkError(null);
                    }}
                    className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-slate-50 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-rajbhasha-navy file:text-white hover:file:bg-slate-800 cursor-pointer"
                  />
                </div>

                <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  <label className="flex items-start space-x-2 cursor-pointer text-amber-950 font-medium">
                    <input
                      type="checkbox"
                      checked={clearExisting}
                      onChange={(e) => setClearExisting(e.target.checked)}
                      className="mt-0.5 rounded border-amber-300 text-rajbhasha-navy focus:ring-amber-500"
                    />
                    <span>
                      <strong>मौजूदा सभी पुराने कर्मचारियों का डेटा हटाकर फ्रेश फाइल लोड करें</strong>
                      <span className="block text-[11px] text-amber-800 font-normal">
                        (टिक करने पर पहले का रोस्टर पूरी तरह मिट जाएगा और केवल इस फाइल का डेटा रहेगा)
                      </span>
                    </span>
                  </label>
                </div>

                {bulkError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{bulkError}</span>
                  </div>
                )}

                {/* Import Results Summary */}
                {bulkResult && (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-3.5 text-xs text-emerald-950 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-emerald-800">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>डेटा सफलतापूर्वक प्रोसेस हुआ!</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                      <div className="bg-white p-2 rounded border border-emerald-200">
                        <span className="text-slate-500 block">कुल पंक्तियाँ:</span>
                        <span className="font-bold">{bulkResult.total_rows_processed}</span>
                      </div>
                      <div className="bg-white p-2 rounded border border-emerald-200">
                        <span className="text-emerald-700 block font-semibold">नये कर्मचारी:</span>
                        <span className="font-bold text-emerald-800">{bulkResult.imported_count}</span>
                      </div>
                      <div className="bg-white p-2 rounded border border-emerald-200">
                        <span className="text-blue-700 block font-semibold">अद्यतन (Updated):</span>
                        <span className="font-bold text-blue-800">{bulkResult.updated_count}</span>
                      </div>
                    </div>

                    {bulkResult.errors?.length > 0 && (
                      <div className="mt-2 p-2 bg-amber-50 border border-amber-200 text-amber-900 rounded text-[11px]">
                        <span className="font-bold block mb-1">चेतावनी / अमान्य पंक्तियाँ:</span>
                        <ul className="list-disc list-inside space-y-0.5">
                          {bulkResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2 flex justify-end space-x-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsBulkModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50"
                  >
                    बंद करें
                  </button>
                  <button
                    type="submit"
                    disabled={bulkLoading || !bulkFile}
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold shadow disabled:opacity-50 flex items-center space-x-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{bulkLoading ? "इम्पोर्ट हो रहा है..." : "रोस्टर में जोड़ें (Import Now)"}</span>
                  </button>
                </div>
              </form>

            </div>
          </div>
        </div>
      )}

      {/* Modal: 1-Click Complete Employee Profile (360° View) */}
      {isProfileModalOpen && profileData?.employee && (() => {
        const emp = profileData.employee;
        const assignedSecs = profileData.sections || [];
        const empNoms = profileData.nominations || [];
        const catDesc =
          emp.employee_category === 'A'
            ? 'क वर्ग (Category A) — मातृभाषा हिंदी / मैट्रिक हिंदी माध्यम'
            : emp.employee_category === 'B'
            ? 'ख वर्ग (Category B) — उर्दू / पंजाबी / कश्मीरी आदि'
            : emp.employee_category === 'C'
            ? 'ग वर्ग (Category C) — मराठी / गुजराती / बंगाली / उड़िया / असमिया'
            : 'घ वर्ग (Category D) — दक्षिण भारतीय एवं अन्य भाषाएं';

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col text-xs">
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-900 to-rajbhasha-navy text-white px-5 py-4 flex items-center justify-between border-b-2 border-rajbhasha-saffron shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center font-bold text-sm shadow">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-white font-devanagari flex items-center gap-2">
                      <span>{emp.name_hi}</span>
                      <span className="bg-white/15 text-amber-300 font-mono text-[11px] px-2 py-0.5 rounded">
                        क्र.सं. {emp.emp_code}
                      </span>
                      {emp.hq_serial_no ? (
                        <span className="bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 font-mono text-[10.5px] px-2 py-0.5 rounded">
                          क्रमांक {emp.hq_serial_no}
                        </span>
                      ) : null}
                    </h3>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      {emp.designation} • {emp.department} {emp.name_en ? `• ${emp.name_en}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => openEditEmpModal(emp)}
                    className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold rounded-lg text-[11px] flex items-center space-x-1 cursor-pointer transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>संशोधित करें</span>
                  </button>
                  <button
                    onClick={() => setIsProfileModalOpen(false)}
                    className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto space-y-4 flex-1 bg-slate-50/50">
                {profileLoading ? (
                  <div className="py-8 text-center text-slate-400">संपूर्ण विवरण लोड हो रहा है...</div>
                ) : (
                  <>
                    {/* Service Status Quick Marker */}
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div>
                        <span className="font-bold text-slate-800 text-xs block">सेवा स्थिति (Service Status):</span>
                        <span className="text-[10.5px] text-slate-500">1-क्लिक में प्रतिनियुक्ति, सेवानिवृत्त या स्थानांतरित चिह्नित करें</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { val: 'Active', label: 'कार्यरत (Active)', activeCls: 'bg-emerald-600 text-white border-emerald-600', idleCls: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' },
                          { val: 'On Deputation', label: 'प्रतिनियुक्ति पर (Deputation)', activeCls: 'bg-purple-600 text-white border-purple-600', idleCls: 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100' },
                          { val: 'Retired', label: 'सेवानिवृत्त (Retired)', activeCls: 'bg-slate-700 text-white border-slate-700', idleCls: 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200' },
                          { val: 'Transferred', label: 'स्थानांतरित (Transferred)', activeCls: 'bg-orange-600 text-white border-orange-600', idleCls: 'bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100' },
                          { val: 'Technically Resigned', label: 'तकनीकी त्यागपत्र (Tech. Resigned)', activeCls: 'bg-rose-600 text-white border-rose-600', idleCls: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100' },
                        ].map((opt) => {
                          const isSelected = (emp.service_status || 'Active') === opt.val;
                          return (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => handleServiceStatusChange(emp.id, opt.val)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${isSelected ? opt.activeCls : opt.idleCls}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Identity & Rajbhasha Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                        <div className="font-bold text-slate-800 flex items-center space-x-1.5 border-b border-slate-100 pb-1.5">
                          <Briefcase className="w-4 h-4 text-rajbhasha-navy" />
                          <span>कार्यालयीन एवं व्यक्तिगत विवरण</span>
                        </div>
                        <div className="grid grid-cols-2 gap-y-2 text-[11.5px]">
                          <span className="text-slate-500">पदनाम (Designation):</span>
                          <span className="font-semibold text-slate-900">{emp.designation}</span>
                          <span className="text-slate-500">स्थान (Location):</span>
                          <span className="font-semibold text-slate-900 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-rose-500" />
                            {emp.department}
                          </span>
                          <span className="text-slate-500">मातृभाषा (Mother Tongue):</span>
                          <span className="font-semibold text-slate-900">{emp.mother_tongue || '-'}</span>
                          <span className="text-slate-500">टंकण / आशुलिपि:</span>
                          <span className="font-semibold text-slate-900">
                            {emp.is_stenographer ? 'आशुलिपिक (Steno)' : emp.is_typist ? 'टंकक (Typist)' : 'सामान्य'}
                          </span>
                          <span className="text-slate-500">टिप्पणी (Remarks):</span>
                          <span className="font-semibold text-purple-700">{emp.remarks || '-'}</span>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                        <div className="font-bold text-slate-800 flex items-center space-x-1.5 border-b border-slate-100 pb-1.5">
                          <Award className="w-4 h-4 text-amber-600" />
                          <span>राजभाषा एवं हिंदी स्तर विवरण</span>
                        </div>
                        <div className="space-y-2 text-[11.5px]">
                          <div>
                            <span className="text-slate-500 block text-[10.5px]">राष्ट्रपति आदेश श्रेणी (Category):</span>
                            <span className="font-bold text-slate-900">{catDesc}</span>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-slate-500">हिंदी ज्ञान स्तर (Level):</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">
                              {emp.hindi_knowledge_level}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">हिंदी योग्यता (Qualification):</span>
                            <span className="font-semibold text-slate-800">{emp.hindi_qualification || 'Matriculation'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Assigned Sections */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                      <div className="font-bold text-slate-800 flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span className="flex items-center space-x-1.5">
                          <Building2 className="w-4 h-4 text-indigo-600" />
                          <span>आवंटित अनुभाग (Assigned Sections)</span>
                        </span>
                        <span className="text-[10.5px] font-mono bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                          {assignedSecs.length}
                        </span>
                      </div>
                      {assignedSecs.length === 0 ? (
                        <p className="text-slate-400 text-[11px] italic">अभी किसी अनुभाग में आवंटित नहीं है।</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {assignedSecs.map((sec) => (
                            <div
                              key={sec.section_id}
                              className="px-3 py-1.5 rounded-lg bg-indigo-50/70 border border-indigo-200 flex items-center space-x-2"
                            >
                              <span className="font-bold text-indigo-950 font-devanagari">{sec.name_hi}</span>
                              {sec.section_code && (
                                <span className="text-[10px] font-mono bg-white px-1.5 py-0.2 rounded border border-indigo-200 text-indigo-700">
                                  {sec.section_code}
                                </span>
                              )}
                              <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded font-semibold">
                                {sec.role}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Workshops Attendance */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                      <div className="font-bold text-slate-800 flex items-center space-x-1.5 border-b border-slate-100 pb-1.5">
                        <CheckCircle className="w-4 h-4 text-teal-600" />
                        <span>हिंदी कार्यशाला उपस्थिति (Workshops Attendance)</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'कार्यशाला 2023', val: emp.workshop_23 },
                          { label: 'कार्यशाला 2024', val: emp.workshop_24 },
                          { label: 'कार्यशाला 2025 (1)', val: emp.workshop_25_1 },
                          { label: 'कार्यशाला 2025 (2)', val: emp.workshop_25_2 },
                        ].map((w, idx) => (
                          <div
                            key={idx}
                            className={`p-2.5 rounded-lg border text-center ${
                              w.val
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}
                          >
                            <div className="text-[10.5px] font-semibold">{w.label}</div>
                            <div className="font-bold mt-1 text-xs">
                              {w.val ? '✓ उपस्थित (Yes)' : '✗ नहीं (No)'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Training Nominations History */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                      <div className="font-bold text-slate-800 flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span className="flex items-center space-x-1.5">
                          <GraduationCap className="w-4 h-4 text-rajbhasha-navy" />
                          <span>प्रशिक्षण नामांकन एवं परिणाम (Training History)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsProfileModalOpen(false);
                            openNominationModal(emp);
                          }}
                          className="text-[11px] bg-rajbhasha-navy hover:bg-slate-800 text-white px-2.5 py-1 rounded-md font-medium cursor-pointer"
                        >
                          + नया नामांकन जोड़ें
                        </button>
                      </div>
                      {empNoms.length === 0 ? (
                        <p className="text-slate-400 text-[11px] italic">कोई प्रशिक्षण नामांकन रिकॉर्ड दर्ज नहीं है।</p>
                      ) : (
                        <div className="space-y-2">
                          {empNoms.map((nom) => (
                            <div key={nom.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                              <div>
                                <div className="font-bold text-slate-900">{nom.course_name_hi}</div>
                                <div className="text-[10.5px] text-slate-500">
                                  {nom.batch_number ? `सत्र: ${nom.batch_number}` : ''} {nom.training_center ? `• ${nom.training_center}` : ''}
                                </div>
                                {nom.remarks && <div className="text-[10px] text-slate-600 mt-0.5">{nom.remarks}</div>}
                              </div>
                              <div className="text-right shrink-0">
                                <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                                  nom.status === 'Passed'
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                    : 'bg-blue-100 text-blue-800 border-blue-300'
                                }`}>
                                  {nom.status === 'Passed' ? 'उत्तीर्ण (Passed)' : nom.status}
                                </span>
                                {nom.result_grade && (
                                  <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">ग्रेड: {nom.result_grade}</div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="p-3.5 bg-white border-t border-slate-200 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="px-4 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg font-medium cursor-pointer"
                >
                  बंद करें (Close)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
};
