import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { 
  Building2, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  RefreshCw, 
  X, 
  Check, 
  Mail, 
  Phone, 
  MapPin, 
  User, 
  UserCheck,
  Award,
  Layers,
  AlertCircle,
  Users,
  UserPlus,
  Shield,
  Briefcase,
  GripVertical,
  Move,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Target,
  Filter,
  SlidersHorizontal,
  ArrowDown,
  HelpCircle,
  PanelRightOpen,
  PanelRightClose,
  MousePointer,
  LayoutGrid,
  List
} from 'lucide-react';

const SANCTIONED_DESIGNATIONS = [
  "आशुलिपिक",
  "कनिष्ठ अनुवाद अधिकारी",
  "कल्याण सहायक",
  "डीईओ",
  "पर्यवेक्षक",
  "बहुकार्यकर्मी",
  "लिपिक",
  "लेखापरीक्षक",
  "वरिष्ठ अनुवाद अधिकारी",
  "वरिष्ठ लेखापरीक्षक",
  "वरिष्ठ लेखापरीक्षा अधिकारी",
  "वरिष्ठ वैयक्तिक सचिव",
  "सहायक पर्यवेक्षक",
  "सहायक लेखापरीक्षा अधिकारी",
  "स्टाफ कार ड्राइवर"
];

export const SectionMaster = () => {
  const { t } = useLanguage();
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  // Sanctioned Designations State
  const [designations, setDesignations] = useState(SANCTIONED_DESIGNATIONS);
  const [isDesignationsModalOpen, setIsDesignationsModalOpen] = useState(false);
  const [newDesignationName, setNewDesignationName] = useState('');
  const [designationSubmitting, setDesignationSubmitting] = useState(false);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  // Dedicated Officials Quick Modal state
  const [isOfficialsModalOpen, setIsOfficialsModalOpen] = useState(false);
  const [activeSectionForOfficials, setActiveSectionForOfficials] = useState(null);
  const [newOfficialData, setNewOfficialData] = useState({
    name: '',
    designation: 'सहायक लेखापरीक्षा अधिकारी',
    phone: '',
    email: '',
    role: 'Staff'
  });
  const [officialActionLoading, setOfficialActionLoading] = useState(false);

  // Drag & Drop Staff Allocation Studio State
  const [isAllocationStudioOpen, setIsAllocationStudioOpen] = useState(false);
  const [selectedAllocSectionId, setSelectedAllocSectionId] = useState(null);
  const [staffPool, setStaffPool] = useState([]);
  const [loadingStaffPool, setLoadingStaffPool] = useState(false);
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [staffDesignationFilter, setStaffDesignationFilter] = useState('सभी');
  const [staffAssignedFilter, setStaffAssignedFilter] = useState('all'); // all, unassigned, assigned
  const [draggedStaff, setDraggedStaff] = useState(null);
  const [isDropTargetHovered, setIsDropTargetHovered] = useState(false);
  const [dragHoveredSectionId, setDragHoveredSectionId] = useState(null);
  const [allocationToast, setAllocationToast] = useState(null);
  
  // Side staff drawer for direct dragging onto main table
  const [isSideDrawerOpen, setIsSideDrawerOpen] = useState(false);
  const [sectionViewMode, setSectionViewMode] = useState('org'); // 'org' | 'table'

  // Refs for HTML5 Drag & Drop bulletproof handling
  const draggedStaffRef = useRef(null);
  const dragEnterCounter = useRef(0);
  const rowDragCounters = useRef({});

  // Form State
  const [formData, setFormData] = useState({
    name_hi: '',
    name_en: '',
    section_code: '',
    head_officer: '',
    sao_name: '',
    aao_name: '',
    email: '',
    phone: '',
    room_no: '',
    description: '',
    is_active: true,
    display_order: 0,
    officials: []
  });

  const loadSections = async () => {
    setLoading(true);
    try {
      let queryParams = [];
      if (searchQuery.trim()) queryParams.push(`search=${encodeURIComponent(searchQuery.trim())}`);
      if (activeFilter !== '') queryParams.push(`is_active=${activeFilter}`);
      const qs = queryParams.length ? `?${queryParams.join('&')}` : '';
      const data = await api.getSections(qs);
      setSections(data || []);

      // Keep activeSectionForOfficials in sync if open
      if (activeSectionForOfficials) {
        const refreshed = (data || []).find(s => s.id === activeSectionForOfficials.id);
        if (refreshed) setActiveSectionForOfficials(refreshed);
      }
    } catch (err) {
      console.error("Failed to load sections:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadDesignations = async () => {
    try {
      const data = await api.getDesignations();
      if (data && data.length > 0) {
        setDesignations(data.map(d => d.name_hi));
      }
    } catch (err) {
      console.warn("Using default sanctioned designations:", err);
    }
  };

  const loadStaffPool = async () => {
    setLoadingStaffPool(true);
    try {
      const data = await api.getStaffPool();
      setStaffPool(data || []);
    } catch (err) {
      console.error("Failed to load staff pool:", err);
    } finally {
      setLoadingStaffPool(false);
    }
  };

  const showToast = (message) => {
    setAllocationToast(message);
    setTimeout(() => setAllocationToast(null), 3500);
  };

  // Keep selectedAllocSectionId in sync with valid section ID
  useEffect(() => {
    if (sections.length > 0 && !selectedAllocSectionId) {
      setSelectedAllocSectionId(sections[0].id);
    }
  }, [sections, selectedAllocSectionId]);

  const getActiveSectionId = () => {
    if (selectedAllocSectionId) return selectedAllocSectionId;
    if (sections.length > 0) return sections[0].id;
    return null;
  };

  const handleOpenAllocationStudio = (sectionId = null) => {
    const targetId = sectionId || selectedAllocSectionId || (sections.length > 0 ? sections[0].id : null);
    if (targetId) setSelectedAllocSectionId(targetId);
    loadStaffPool();
    setIsAllocationStudioOpen(true);
  };

  const handleAssignStaff = async (sectionId, staffItem) => {
    const targetSecId = sectionId || getActiveSectionId();
    if (!targetSecId) {
      alert("कृपया पहले एक अनुभाग चुनें।");
      return;
    }
    if (!staffItem || !staffItem.name_hi) {
      alert("अमान्य कार्मिक विवरण।");
      return;
    }

    try {
      await api.assignStaffToSection(targetSecId, {
        name: staffItem.name_hi,
        designation: staffItem.designation
      });
      await Promise.all([loadSections(), loadStaffPool()]);
      const sec = sections.find(s => s.id === targetSecId);
      showToast(`✓ '${staffItem.name_hi}' को '${sec?.name_hi || 'अनुभाग'}' में सफलतापूर्वक आवंटित किया गया!`);
    } catch (err) {
      alert("आवंटन में त्रुटि: " + err.message);
    }
  };

  const handleUnassignStaff = async (sectionId, staffName) => {
    const targetSecId = sectionId || getActiveSectionId();
    if (!targetSecId || !staffName) return;

    try {
      await api.unassignStaffFromSection(targetSecId, staffName);
      await Promise.all([loadSections(), loadStaffPool()]);
      showToast(`'${staffName}' को अनुभाग से हटा दिया गया`);
    } catch (err) {
      alert("त्रुटि: " + err.message);
    }
  };

  // Drag and Drop handlers with Drag Ref & Global State
  const handleDragStart = (e, staff) => {
    draggedStaffRef.current = staff;
    window.__activeDraggedStaff = staff;
    setDraggedStaff(staff);
    try {
      e.dataTransfer.setData('application/json', JSON.stringify(staff));
      e.dataTransfer.setData('text/plain', JSON.stringify(staff));
    } catch (err) {
      console.warn("dataTransfer error:", err);
    }
    e.dataTransfer.effectAllowed = 'copyMove';
  };

  const handleDragEnd = () => {
    setDraggedStaff(null);
    draggedStaffRef.current = null;
    window.__activeDraggedStaff = null;
    dragEnterCounter.current = 0;
    setIsDropTargetHovered(false);
    setDragHoveredSectionId(null);
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    dragEnterCounter.current += 1;
    setIsDropTargetHovered(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    dragEnterCounter.current -= 1;
    if (dragEnterCounter.current <= 0) {
      dragEnterCounter.current = 0;
      setIsDropTargetHovered(false);
    }
  };

  const handleDropOnActiveSection = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragEnterCounter.current = 0;
    setIsDropTargetHovered(false);

    let staff = draggedStaffRef.current || window.__activeDraggedStaff || draggedStaff;
    if (!staff) {
      try {
        const raw = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain');
        if (raw) staff = JSON.parse(raw);
      } catch (err) {
        console.error("Drop parse error:", err);
      }
    }

    const targetSecId = getActiveSectionId();
    if (!staff) {
      showToast("⚠️ कृपया कर्मचारी कार्ड को खींचकर यहाँ छोड़ें");
      return;
    }
    if (!targetSecId) {
      showToast("⚠️ कृपया पहले एक अनुभाग का चयन करें");
      return;
    }

    await handleAssignStaff(targetSecId, staff);
    handleDragEnd();
  };

  // Direct drop onto any section card/row
  const handleDropOnSpecificSection = async (e, secId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragHoveredSectionId(null);
    if (rowDragCounters.current[secId]) rowDragCounters.current[secId] = 0;

    let staff = draggedStaffRef.current || window.__activeDraggedStaff || draggedStaff;
    if (!staff) {
      try {
        const raw = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain');
        if (raw) staff = JSON.parse(raw);
      } catch (err) {
        console.error("Drop parse error:", err);
      }
    }

    if (staff && secId) {
      await handleAssignStaff(secId, staff);
    }
    handleDragEnd();
  };

  // Drag directly onto a table row in the main Section Master table
  const handleTableRowDragEnter = (e, secId) => {
    e.preventDefault();
    rowDragCounters.current[secId] = (rowDragCounters.current[secId] || 0) + 1;
    setDragHoveredSectionId(secId);
  };

  const handleTableRowDragOver = (e, secId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (dragHoveredSectionId !== secId) {
      setDragHoveredSectionId(secId);
    }
  };

  const handleTableRowDragLeave = (e, secId) => {
    e.preventDefault();
    rowDragCounters.current[secId] = (rowDragCounters.current[secId] || 0) - 1;
    if (rowDragCounters.current[secId] <= 0) {
      rowDragCounters.current[secId] = 0;
      if (dragHoveredSectionId === secId) setDragHoveredSectionId(null);
    }
  };

  const handleTableRowDrop = async (e, secId) => {
    await handleDropOnSpecificSection(e, secId);
  };

  // Filtered Staff Pool Calculation (Fixing the Missing Variable)
  const filteredStaffPool = staffPool.filter(staff => {
    if (staffSearchQuery.trim()) {
      const q = staffSearchQuery.trim().toLowerCase();
      const matchName = (staff.name_hi || '').toLowerCase().includes(q) || (staff.name_en || '').toLowerCase().includes(q);
      const matchDes = (staff.designation || '').toLowerCase().includes(q);
      const matchSec = (staff.assigned_section_name || '').toLowerCase().includes(q);
      if (!matchName && !matchDes && !matchSec) return false;
    }
    if (staffDesignationFilter && staffDesignationFilter !== 'सभी') {
      if (!(staff.designation || '').includes(staffDesignationFilter)) return false;
    }
    if (staffAssignedFilter === 'unassigned' && staff.is_assigned) return false;
    if (staffAssignedFilter === 'assigned' && !staff.is_assigned) return false;
    return true;
  });

  const getDesignationBadgeClass = (des) => {
    if (!des) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (des.includes('वरिष्ठ लेखापरीक्षा अधिकारी') || des.includes('SAO')) {
      return 'bg-amber-100 text-amber-900 border-amber-300 font-bold';
    }
    if (des.includes('सहायक लेखापरीक्षा अधिकारी') || des.includes('AAO')) {
      return 'bg-indigo-100 text-indigo-900 border-indigo-300 font-bold';
    }
    if (des.includes('पर्यवेक्षक')) {
      return 'bg-sky-100 text-sky-900 border-sky-300 font-semibold';
    }
    if (des.includes('लेखापरीक्षक')) {
      return 'bg-emerald-100 text-emerald-900 border-emerald-300 font-semibold';
    }
    if (des.includes('अनुवाद')) {
      return 'bg-teal-100 text-teal-900 border-teal-300 font-semibold';
    }
    if (des.includes('आशुलिपिक') || des.includes('सचिव')) {
      return 'bg-purple-100 text-purple-900 border-purple-300 font-semibold';
    }
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  useEffect(() => {
    loadDesignations();
  }, []);

  useEffect(() => {
    loadSections();
  }, [activeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadSections();
  };

  const handleOpenAddModal = () => {
    setEditingSection(null);
    setFormData({
      name_hi: '',
      name_en: '',
      section_code: '',
      head_officer: '',
      sao_name: '',
      aao_name: '',
      email: '',
      phone: '',
      room_no: '',
      description: '',
      is_active: true,
      display_order: sections.length + 1,
      officials: []
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (sec) => {
    setEditingSection(sec);
    setFormData({
      name_hi: sec.name_hi || '',
      name_en: sec.name_en || '',
      section_code: sec.section_code || '',
      head_officer: sec.head_officer || '',
      sao_name: sec.sao_name || '',
      aao_name: sec.aao_name || '',
      email: sec.email || '',
      phone: sec.phone || '',
      room_no: sec.room_no || '',
      description: sec.description || '',
      is_active: sec.is_active,
      display_order: sec.display_order || 0,
      officials: (sec.officials || []).map(o => ({
        id: o.id,
        name: o.name || '',
        designation: o.designation || '',
        role: o.role || 'Staff',
        phone: o.phone || '',
        email: o.email || '',
        display_order: o.display_order || 0
      }))
    });
    setIsModalOpen(true);
  };

  // Helper methods for dynamic official rows in Section Edit Modal
  const handleAddOfficialRow = () => {
    setFormData(prev => ({
      ...prev,
      officials: [
        ...prev.officials,
        {
          name: '',
          designation: designations[0] || 'सहायक लेखापरीक्षा अधिकारी',
          role: 'Staff',
          phone: '',
          email: '',
          display_order: prev.officials.length + 1
        }
      ]
    }));
  };

  const handleUpdateOfficialRow = (index, field, value) => {
    setFormData(prev => {
      const updated = [...prev.officials];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, officials: updated };
    });
  };

  const handleRemoveOfficialRow = (index) => {
    setFormData(prev => ({
      ...prev,
      officials: prev.officials.filter((_, i) => i !== index)
    }));
  };

  // Handlers for Dedicated Quick Officials Modal
  const handleOpenOfficialsModal = (sec) => {
    setActiveSectionForOfficials(sec);
    setNewOfficialData({
      name: '',
      designation: designations[0] || 'सहायक लेखापरीक्षा अधिकारी',
      phone: '',
      email: '',
      role: 'Staff'
    });
    setIsOfficialsModalOpen(true);
  };

  const handleCreateNewDesignation = async (e) => {
    e.preventDefault();
    if (!newDesignationName.trim()) {
      alert("कृपया पदनाम दर्ज करें।");
      return;
    }
    setDesignationSubmitting(true);
    try {
      await api.createDesignation({
        name_hi: newDesignationName.trim(),
        display_order: designations.length + 1
      });
      setNewDesignationName('');
      await loadDesignations();
      alert(`पदनाम '${newDesignationName.trim()}' सफलतापूर्वक जोड़ा गया!`);
    } catch (err) {
      alert("पदनाम जोड़ने में त्रुटि: " + err.message);
    } finally {
      setDesignationSubmitting(false);
    }
  };

  const handleQuickAddOfficial = async (e) => {
    e.preventDefault();
    if (!newOfficialData.name.trim()) {
      alert("कृपया अधिकारी/कर्मचारी का नाम दर्ज करें।");
      return;
    }
    setOfficialActionLoading(true);
    try {
      await api.addSectionOfficial(activeSectionForOfficials.id, newOfficialData);
      setNewOfficialData({
        name: '',
        designation: 'सहायक लेखा परीक्षा अधिकारी (एएओ)',
        phone: '',
        email: '',
        role: 'Staff'
      });
      await loadSections();
    } catch (err) {
      alert("अधिकारी जोड़ने में त्रुटि: " + err.message);
    } finally {
      setOfficialActionLoading(false);
    }
  };

  const handleQuickDeleteOfficial = async (officialId, officialName) => {
    if (!window.confirm(`क्या आप निश्चित रूप से '${officialName}' को इस अनुभाग से हटाना चाहते हैं?`)) {
      return;
    }
    setOfficialActionLoading(true);
    try {
      await api.deleteSectionOfficial(activeSectionForOfficials.id, officialId);
      await loadSections();
    } catch (err) {
      alert("अधिकारी हटाने में त्रुटि: " + err.message);
    } finally {
      setOfficialActionLoading(false);
    }
  };

  const handleSaveSection = async (e) => {
    e.preventDefault();
    if (!formData.name_hi.trim()) {
      alert("कृपया अनुभाग का हिंदी नाम दर्ज करें।");
      return;
    }
    setFormSubmitting(true);
    try {
      if (editingSection) {
        await api.updateSection(editingSection.id, formData);
      } else {
        await api.createSection(formData);
      }
      setIsModalOpen(false);
      loadSections();
    } catch (err) {
      alert("अनुभाग सुरक्षित करने में त्रुटि: " + err.message);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteSection = async (sec) => {
    if (!window.confirm(`क्या आप निश्चित रूप से अनुभाग '${sec.name_hi}' को हटाना चाहते हैं?`)) {
      return;
    }
    try {
      await api.deleteSection(sec.id);
      loadSections();
    } catch (err) {
      alert("अनुभाग हटाने में त्रुटि: " + err.message);
    }
  };

  const handleSeedDefaults = async () => {
    if (!window.confirm("क्या आप मानक केंद्रीय सरकारी अनुभागों (प्रशासन, लेखा, स्थापना, राजभाषा, सतर्कता आदि) को स्वतः जोड़ना चाहते हैं?")) {
      return;
    }
    setIsSeeding(true);
    try {
      await api.seedDefaultSections();
      loadSections();
      alert("मानक सरकारी अनुभाग सफलतापूर्वक जोड़े गए!");
    } catch (err) {
      alert("अनुभाग जोड़ने में त्रुटि: " + err.message);
    } finally {
      setIsSeeding(false);
    }
  };

  const activeCount = sections.filter(s => s.is_active).length;
  const saoCount = sections.filter(s => (s.sao_name && s.sao_name.trim()) || (s.head_officer && s.head_officer.trim())).length;
  const aaoCount = sections.filter(s => s.aao_name && s.aao_name.trim()).length;
  const totalOfficialsCount = sections.reduce((acc, s) => acc + (s.officials?.length || 0), 0);

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-rajbhasha-navy" />
            <span>अनुभाग एवं प्रभाग प्रबंधन (Sections & Personnel Master)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            कार्यालय के समस्त लेखा परीक्षा अनुभागों, एसएओ, एएओ एवं पदस्थापित अधिकारियों व कर्मचारियों की केंद्रीय निर्देशिका।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleOpenAllocationStudio()}
            className="flex items-center space-x-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold px-4 py-2 rounded-lg text-xs shadow-md transition transform hover:scale-[1.02] cursor-pointer"
            title="149 कर्मचारियों की सूची से किसी भी अनुभाग में ड्रैग एंड ड्रॉप द्वारा नाम आवंटित करें"
          >
            <Target className="w-4 h-4 text-white" />
            <span>🎯 ड्रैग एंड ड्रॉप स्टूडियो</span>
          </button>

          <button
            onClick={() => {
              if (!isSideDrawerOpen) loadStaffPool();
              setIsSideDrawerOpen(!isSideDrawerOpen);
            }}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold shadow-sm transition cursor-pointer border ${
              isSideDrawerOpen
                ? 'bg-amber-100 text-amber-900 border-amber-400 font-bold'
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-300'
            }`}
            title="मुख्य तालिका पर सीधे ड्रैग एंड ड्रॉप करने के लिए कार्मिक ट्रे खोलें/बंद करें"
          >
            {isSideDrawerOpen ? <PanelRightClose className="w-3.5 h-3.5 text-amber-700" /> : <PanelRightOpen className="w-3.5 h-3.5 text-slate-600" />}
            <span>{isSideDrawerOpen ? 'कार्मिक ट्रे बंद करें' : 'कार्मिक ट्रे (149 कार्मिक)'}</span>
          </button>

          <button
            onClick={() => setIsDesignationsModalOpen(true)}
            className="flex items-center space-x-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-300 font-semibold px-3.5 py-2 rounded-lg text-xs shadow-sm transition cursor-pointer"
            title="कार्यालयीन 15 स्वीकृत पदनामों की निर्देशिका देखें व नए पदनाम जोड़ें"
          >
            <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
            <span>स्वीकृत पदनाम ({designations.length})</span>
          </button>

          <button
            onClick={handleSeedDefaults}
            disabled={isSeeding}
            className="flex items-center space-x-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-semibold px-3.5 py-2 rounded-lg text-xs shadow-sm transition disabled:opacity-50"
            title="मानक लेखा परीक्षा अनुभाग स्वतः जोड़ें"
          >
            <Sparkles className={`w-3.5 h-3.5 text-amber-600 ${isSeeding ? 'animate-spin' : ''}`} />
            <span>{isSeeding ? 'जोड़ा जा रहा है...' : 'मानक अनुभाग जोड़ें (Seed Defaults)'}</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center space-x-1.5 bg-rajbhasha-navy hover:bg-slate-800 text-white font-semibold px-4 py-2 rounded-lg text-xs shadow transition"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>नया अनुभाग जोड़ें</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">कुल अनुभाग (Total Sections)</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{sections.length}</h3>
          </div>
          <div className="w-10 h-10 bg-blue-50 text-blue-700 rounded-lg flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">सक्रिय अनुभाग (Active)</p>
            <h3 className="text-2xl font-bold text-emerald-700 mt-1">{activeCount}</h3>
          </div>
          <div className="w-10 h-10 bg-emerald-50 text-emerald-700 rounded-lg flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">कुल पदस्थापित सदस्य (Personnel)</p>
            <h3 className="text-2xl font-bold text-indigo-700 mt-1">{totalOfficialsCount}</h3>
          </div>
          <div className="w-10 h-10 bg-indigo-50 text-indigo-700 rounded-lg flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">पर्यवेक्षक प्रभारी (SAO / AAO)</p>
            <h3 className="text-sm font-bold text-amber-800 mt-2">
              <span>{saoCount} एसएओ</span> • <span>{aaoCount} एएओ</span>
            </h3>
          </div>
          <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-lg flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="अनुभाग का नाम, कोड या प्रभारी से खोजें..."
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
        </form>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 font-medium">स्थिति:</span>
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="py-1.5 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none"
            >
              <option value="">सभी (All)</option>
              <option value="true">केवल सक्रिय (Active Only)</option>
              <option value="false">निष्क्रिय (Inactive)</option>
            </select>
          </div>

          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setSectionViewMode('org')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center space-x-1 cursor-pointer transition ${
                sectionViewMode === 'org' ? 'bg-rajbhasha-navy text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>संगठन चार्ट</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionViewMode('table')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center space-x-1 cursor-pointer transition ${
                sectionViewMode === 'table' ? 'bg-rajbhasha-navy text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>तालिका</span>
            </button>
          </div>

          <button
            onClick={loadSections}
            disabled={loading}
            className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 transition"
            title="रिफ्रेश करें"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Sections Table Container with Side Staff Tray */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        
        {/* Visual Org Chart View OR Main Table */}
        {sectionViewMode === 'org' ? (
          <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">
            {loading ? (
              <div className="col-span-full py-10 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                अनुभाग लोड हो रहे हैं...
              </div>
            ) : sections.length === 0 ? (
              <div className="col-span-full py-10 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                कोई अनुभाग नहीं मिला
              </div>
            ) : (
              sections.map((sec) => (
                <div
                  key={sec.id}
                  onDragEnter={(e) => handleTableRowDragEnter(e, sec.id)}
                  onDragOver={(e) => handleTableRowDragOver(e, sec.id)}
                  onDragLeave={(e) => handleTableRowDragLeave(e, sec.id)}
                  onDrop={(e) => handleTableRowDrop(e, sec.id)}
                  className={`bg-white rounded-xl border p-3.5 shadow-2xs transition flex flex-col justify-between gap-2.5 ${
                    dragHoveredSectionId === sec.id
                      ? 'border-amber-500 ring-2 ring-amber-400 bg-amber-50/40'
                      : 'border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 font-devanagari text-xs truncate">{sec.name_hi}</div>
                        {sec.section_code && (
                          <span className="inline-block mt-0.5 font-mono text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded border border-slate-200">
                            {sec.section_code}
                          </span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono font-bold text-[10px] shrink-0">
                        {sec.officials?.length || 0} सदस्य
                      </span>
                    </div>

                    {/* Supervisory Tier */}
                    <div className="grid grid-cols-2 gap-1.5 my-2">
                      <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200/80">
                        <div className="text-[9.5px] font-bold text-amber-800 uppercase">एसएओ (SAO)</div>
                        <div className="text-[11px] font-semibold text-slate-900 truncate mt-0.5">
                          {sec.sao_name || 'नामित नहीं'}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-indigo-50/70 border border-indigo-200/80">
                        <div className="text-[9.5px] font-bold text-indigo-800 uppercase">एएओ (AAO)</div>
                        <div className="text-[11px] font-semibold text-slate-900 truncate mt-0.5">
                          {sec.aao_name || 'नामित नहीं'}
                        </div>
                      </div>
                    </div>

                    {/* Officials Tier */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {sec.officials && sec.officials.length > 0 ? (
                        sec.officials.map((off) => (
                          <span
                            key={off.id}
                            className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] border ${getDesignationBadgeClass(off.designation)}`}
                            title={off.designation || ''}
                          >
                            <User className="w-2.5 h-2.5 shrink-0" />
                            <span className="truncate max-w-[115px]">{off.name}</span>
                          </span>
                        ))
                      ) : (
                        <span className="text-[10.5px] text-slate-400 italic">कोई अतिरिक्त कार्मिक आवंटित नहीं</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleOpenAllocationStudio(sec.id)}
                      className="text-[10.5px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 rounded-md flex items-center space-x-1 cursor-pointer"
                    >
                      <Target className="w-3 h-3" />
                      <span>स्टाफ आवंटित करें</span>
                    </button>
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => handleOpenOfficialsModal(sec)}
                        className="p-1 text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"
                        title="अधिकारी प्रबंधित करें"
                      >
                        <Users className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(sec)}
                        className="p-1 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                        title="संशोधित करें"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
        <div className="flex-1 w-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-3.5 py-3 w-10 text-center">क्र.सं.</th>
                  <th className="px-3.5 py-3">अनुभाग का नाम (हिंदी व अंग्रेजी)</th>
                  <th className="px-3.5 py-3">अनुभाग कोड</th>
                  <th className="px-3.5 py-3">एसएओ (SAO)</th>
                  <th className="px-3.5 py-3">एएओ (AAO)</th>
                  <th className="px-3.5 py-3">पदस्थापित अधिकारी व कर्मचारी (Personnel)</th>
                  <th className="px-3.5 py-3">स्थान / कमरा</th>
                  <th className="px-3.5 py-3">संपर्क</th>
                  <th className="px-3.5 py-3 text-center">स्थिति</th>
                  <th className="px-3.5 py-3 text-right">कार्रवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-400">अनुभाग लोड हो रहे हैं...</td>
                  </tr>
                ) : sections.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center">
                      <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-700">अभी तक कोई अनुभाग दर्ज नहीं किया गया है</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                        आप ऊपर दिए गए <strong>"मानक अनुभाग जोड़ें"</strong> बटन पर क्लिक करके सामान्य सरकारी अनुभागों को एक क्लिक में जोड़ सकते हैं।
                      </p>
                      <button
                        onClick={handleSeedDefaults}
                        className="mt-3 inline-flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-600 text-white font-medium px-4 py-2 rounded-lg text-xs shadow transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>मानक सरकारी अनुभाग अभी जोड़ें</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  sections.map((sec, idx) => (
                    <tr 
                      key={sec.id} 
                      onDragEnter={(e) => handleTableRowDragEnter(e, sec.id)}
                      onDragOver={(e) => handleTableRowDragOver(e, sec.id)}
                      onDragLeave={(e) => handleTableRowDragLeave(sec.id)}
                      onDrop={(e) => handleTableRowDrop(e, sec.id)}
                      className={`transition ${dragHoveredSectionId === sec.id ? 'bg-amber-100 ring-2 ring-amber-500 scale-[1.002] shadow-sm' : 'hover:bg-slate-50/80'}`}
                    >
                    <td className="px-3.5 py-3 text-center text-slate-400 font-mono">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="font-bold text-slate-900 font-devanagari text-[13px]">{sec.name_hi}</div>
                      {sec.name_en && (
                        <div className="text-[11px] text-slate-500 italic mt-0.5">{sec.name_en}</div>
                      )}
                      {sec.description && (
                        <div className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{sec.description}</div>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      {sec.section_code ? (
                        <span className="font-mono bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-[11px] font-semibold border border-slate-200">
                          {sec.section_code}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      {sec.sao_name ? (
                        <div className="flex items-center space-x-1.5">
                          <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="font-semibold text-slate-800">{sec.sao_name}</span>
                        </div>
                      ) : sec.head_officer ? (
                        <div className="flex items-center space-x-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="text-slate-600">{sec.head_officer}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">दर्ज नहीं</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      {sec.aao_name ? (
                        <div className="flex items-center space-x-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="font-semibold text-slate-800">{sec.aao_name}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">दर्ज नहीं</span>
                      )}
                    </td>

                    {/* All Personnel / Officials in Section */}
                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-1.5 max-w-[280px]">
                        {sec.officials && sec.officials.length > 0 ? (
                          <>
                            {sec.officials.slice(0, 3).map(off => (
                              <span 
                                key={off.id}
                                title={`${off.name} (${off.designation || 'कर्मचारी'})${off.phone ? ' - ' + off.phone : ''}`}
                                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10.5px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition"
                              >
                                <User className="w-3 h-3 text-slate-500" />
                                <span className="font-semibold">{off.name}</span>
                                {off.designation && (
                                  <span className="text-[9.5px] text-slate-500 font-normal">
                                    ({off.designation.split('(')[0].trim()})
                                  </span>
                                )}
                              </span>
                            ))}
                            {sec.officials.length > 3 && (
                              <button
                                onClick={() => handleOpenOfficialsModal(sec)}
                                className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
                                title="सभी अधिकारी व कर्मचारी देखें"
                              >
                                +{sec.officials.length - 3} अन्य
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenOfficialsModal(sec)}
                              className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 p-1 rounded transition text-[10px] font-semibold flex items-center gap-0.5"
                              title="अधिकारी व कर्मचारी सूची प्रबंधित करें"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleOpenOfficialsModal(sec)}
                            className="inline-flex items-center space-x-1 text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 px-2 py-1 rounded text-[11px] border border-dashed border-slate-300 transition cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3 text-indigo-500" />
                            <span>+ अधिकारी जोड़ें</span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-3.5 py-3">
                      {sec.room_no ? (
                        <div className="flex items-center space-x-1.5 text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{sec.room_no}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="space-y-0.5 text-[11px]">
                        {sec.email && (
                          <div className="flex items-center space-x-1 text-slate-600 truncate max-w-[150px]">
                            <Mail className="w-3 h-3 text-blue-500 shrink-0" />
                            <span className="truncate">{sec.email}</span>
                          </div>
                        )}
                        {sec.phone && (
                          <div className="flex items-center space-x-1 text-slate-600">
                            <Phone className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>{sec.phone}</span>
                          </div>
                        )}
                        {!sec.email && !sec.phone && <span className="text-slate-400">-</span>}
                      </div>
                    </td>
                    <td className="px-3.5 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        sec.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {sec.is_active ? 'सक्रिय (Active)' : 'निष्क्रिय'}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => handleOpenAllocationStudio(sec.id)}
                          className="p-1.5 text-amber-700 hover:text-amber-900 hover:bg-amber-100 rounded transition flex items-center space-x-1 cursor-pointer font-medium"
                          title="इस अनुभाग में ड्रैग एंड ड्रॉप द्वारा स्टाफ आवंटित करें"
                        >
                          <Target className="w-3.5 h-3.5 text-amber-600" />
                          <span className="text-[11px] hidden xl:inline">आवंटन</span>
                        </button>
                        <button
                          onClick={() => handleOpenOfficialsModal(sec)}
                          className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded transition flex items-center space-x-1"
                          title="अधिकारी व कर्मचारी प्रबंधित करें (Manage Officials)"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span className="text-[11px] font-medium hidden 2xl:inline">
                            अधिकारी ({sec.officials?.length || 0})
                          </span>
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(sec)}
                          className="p-1.5 text-slate-500 hover:text-rajbhasha-navy hover:bg-slate-100 rounded transition"
                          title="अनुभाग संशोधित करें"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSection(sec)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                          title="हटाएं"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
        )}

      {/* Side Draggable Staff Drawer */}
      {isSideDrawerOpen && (
        <div className="w-full lg:w-80 bg-white rounded-xl border border-amber-300 shadow-xl p-3 shrink-0 flex flex-col h-[75vh] sticky top-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <div className="flex items-center space-x-1.5">
              <Users className="w-4 h-4 text-amber-600" />
              <span className="font-bold text-xs text-slate-800">
                कार्मिक ड्रैग पैलेट ({staffPool.length})
              </span>
            </div>
            <button
              onClick={() => setIsSideDrawerOpen(false)}
              className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              title="ट्रे बंद करें"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 my-2 text-[10.5px] text-amber-900 flex items-start gap-1.5">
            <Move className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>किसी भी कार्ड को खींचकर बाईं ओर किसी भी अनुभाग पंक्ति पर छोड़ें!</span>
          </div>

          {/* Quick search inside drawer */}
          <div className="relative mb-2">
            <input
              type="text"
              value={staffSearchQuery}
              onChange={(e) => setStaffSearchQuery(e.target.value)}
              placeholder="नाम/पदनाम से खोजें..."
              className="w-full pl-7 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rajbhasha-navy focus:outline-none"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
          </div>

          {/* Draggable Cards List in Drawer */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filteredStaffPool.map((staff) => (
              <div
                key={staff.id}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, staff)}
                onDragEnd={handleDragEnd}
                className="bg-white rounded-lg p-2 border border-slate-200 hover:border-amber-400 hover:bg-amber-50/30 transition shadow-2xs cursor-grab active:cursor-grabbing flex items-center justify-between gap-1 select-none"
                title="इसे खींचकर बाईं ओर किसी भी अनुभाग पंक्ति पर छोड़ें"
              >
                <div className="flex items-center space-x-1.5 min-w-0">
                  <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 font-devanagari text-[11.5px] truncate">
                      {staff.name_hi}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {staff.designation}
                    </div>
                  </div>
                </div>
                {staff.assigned_section_name ? (
                  <span className="text-[9px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded truncate max-w-[80px]" title={staff.assigned_section_name}>
                    {staff.assigned_section_name}
                  </span>
                ) : (
                  <span className="text-[9px] text-blue-600 font-medium">उपलब्ध</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      </div>

      {/* Modal: Add / Edit Section */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col text-xs">
            
            {/* Header */}
            <div className="bg-rajbhasha-navy text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-rajbhasha-saffron">
              <div className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-amber-300" />
                <h3 className="font-bold text-sm text-white">
                  {editingSection ? 'अनुभाग विवरण संशोधित करें' : 'नया अनुभाग पंजीकृत करें'}
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveSection} className="p-5 space-y-4 overflow-y-auto flex-1">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    अनुभाग का नाम (हिंदी में): *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name_hi}
                    onChange={(e) => setFormData({...formData, name_hi: e.target.value})}
                    placeholder="उदा. एसएओ/प्रशासन, एसएओ/समन्वय"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none font-devanagari text-[13px]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    अनुभाग का नाम (अंग्रेजी में / English Name):
                  </label>
                  <input
                    type="text"
                    value={formData.name_en}
                    onChange={(e) => setFormData({...formData, name_en: e.target.value})}
                    placeholder="e.g. SAO / Administration"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    अनुभाग कोड (Section Code):
                  </label>
                  <input
                    type="text"
                    value={formData.section_code}
                    onChange={(e) => setFormData({...formData, section_code: e.target.value.toUpperCase()})}
                    placeholder="उदा. SAO-ADMIN, SAO-COORD"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    क्रम संख्या (Display Order):
                  </label>
                  <input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({...formData, display_order: parseInt(e.target.value) || 0})}
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* SAO and AAO Supervisory Officers */}
              <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200 space-y-3">
                <div className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  <span>अनुभाग मुख्य पर्यवेक्षक (SAO & AAO)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      वरिष्ठ लेखा परीक्षा अधिकारी (एसएओ / SAO):
                    </label>
                    <input
                      type="text"
                      value={formData.sao_name}
                      onChange={(e) => setFormData({...formData, sao_name: e.target.value})}
                      placeholder="उदा. श्री / श्रीमती ... (SAO)"
                      className="w-full p-2 border border-amber-300 bg-white rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      सहायक लेखा परीक्षा अधिकारी (एएओ / AAO):
                    </label>
                    <input
                      type="text"
                      value={formData.aao_name}
                      onChange={(e) => setFormData({...formData, aao_name: e.target.value})}
                      placeholder="उदा. श्री / श्रीमती ... (AAO)"
                      className="w-full p-2 border border-amber-300 bg-white rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Officials Repeater - As many as required */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-slate-800 text-xs">
                      अनुभाग के अधिकारी व कर्मचारी (Personnel & Staff):
                    </span>
                    <span className="bg-indigo-100 text-indigo-800 font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-full">
                      {formData.officials.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddOfficialRow}
                    className="flex items-center space-x-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-300 font-semibold px-2.5 py-1 rounded-lg text-[11px] shadow-sm transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-indigo-600" />
                    <span>+ अधिकारी/कर्मचारी जोड़ें</span>
                  </button>
                </div>

                {formData.officials.length === 0 ? (
                  <div className="text-center py-4 bg-white rounded-lg border border-dashed border-slate-300 text-slate-400 text-[11px]">
                    <p>इस अनुभाग में अभी कोई अतिरिक्त अधिकारी/कर्मचारी दर्ज नहीं है।</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      आप जितने चाहें उतने अधिकारियों/कर्मचारियों (एसएओ, एएओ, वरिष्ठ लेखा परीक्षक, लेखा परीक्षक, डीईओ आदि) के नाम यहाँ जोड़ सकते हैं।
                    </p>
                    <button
                      type="button"
                      onClick={handleAddOfficialRow}
                      className="mt-2 text-indigo-600 hover:underline font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>पहला अधिकारी/कर्मचारी जोड़ें</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {formData.officials.map((off, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200 shadow-xs">
                        <span className="text-slate-400 font-mono text-[10px] w-5 text-center shrink-0">
                          {idx + 1}.
                        </span>
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            required
                            value={off.name}
                            onChange={(e) => handleUpdateOfficialRow(idx, 'name', e.target.value)}
                            placeholder="अधिकारी/कर्मचारी का नाम *"
                            className="p-1.5 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-rajbhasha-navy focus:outline-none"
                          />
                          <select
                            value={off.designation || ''}
                            onChange={(e) => handleUpdateOfficialRow(idx, 'designation', e.target.value)}
                            className="p-1.5 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-rajbhasha-navy focus:outline-none bg-white font-medium"
                          >
                            <option value="" disabled>-- पदनाम चुनें --</option>
                            {designations.map((d, dIdx) => (
                              <option key={dIdx} value={d}>{d}</option>
                            ))}
                            {!designations.includes(off.designation) && off.designation && (
                              <option value={off.designation}>{off.designation}</option>
                            )}
                          </select>
                          <input
                            type="text"
                            value={off.phone || ''}
                            onChange={(e) => handleUpdateOfficialRow(idx, 'phone', e.target.value)}
                            placeholder="फोन / मोबाइल / एक्स."
                            className="p-1.5 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-rajbhasha-navy focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveOfficialRow(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition shrink-0 cursor-pointer"
                          title="हटाएं"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    कमरा सं. / कार्यालय स्थल:
                  </label>
                  <input
                    type="text"
                    value={formData.room_no}
                    onChange={(e) => setFormData({...formData, room_no: e.target.value})}
                    placeholder="उदा. कमरा सं. 104, द्वितीय तल"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    दूरभाष / फोन / इंटरकॉम:
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="उदा. 011-2309XXXX, एक्स. 204"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  विभागीय ईमेल (Official Email):
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="उदा. admin-section@nic.in"
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  संक्षिप्त कार्य विवरण / टिप्पणी:
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="अनुभाग के मुख्य कार्य या दायित्व..."
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="is_active_check"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                  className="rounded border-slate-300 text-rajbhasha-navy focus:ring-rajbhasha-navy"
                />
                <label htmlFor="is_active_check" className="font-semibold text-slate-700 cursor-pointer">
                  सक्रिय अनुभाग (Active Section)
                </label>
              </div>

              {/* Form Buttons */}
              <div className="pt-3 flex justify-end space-x-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-5 py-2 bg-rajbhasha-navy text-white rounded-lg hover:bg-slate-800 font-semibold flex items-center gap-1.5 shadow disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{formSubmitting ? 'सुरक्षित हो रहा है...' : 'सुरक्षित करें'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Dedicated Quick Officials Management Modal */}
      {isOfficialsModalOpen && activeSectionForOfficials && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col text-xs">
            
            {/* Header */}
            <div className="bg-rajbhasha-navy text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-rajbhasha-saffron">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <span>अनुभाग अधिकारी व कर्मचारी निर्देशिका</span>
                    <span className="bg-amber-400 text-slate-900 px-2 py-0.5 rounded text-[11px] font-bold font-devanagari">
                      {activeSectionForOfficials.name_hi}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    इस अनुभाग में पदस्थापित सभी अधिकारियों एवं कर्मचारियों की सूची एवं नए नाम दर्ज करें।
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsOfficialsModalOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Quick Add Form */}
              <form onSubmit={handleQuickAddOfficial} className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200 space-y-3">
                <div className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-amber-600" />
                  <span>नया अधिकारी/कर्मचारी जोड़ें (Add to {activeSectionForOfficials.name_hi})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      अधिकारी / कर्मचारी का नाम: *
                    </label>
                    <input
                      type="text"
                      required
                      value={newOfficialData.name}
                      onChange={(e) => setNewOfficialData({...newOfficialData, name: e.target.value})}
                      placeholder="उदा. श्री राजेश कुमार"
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      पदनाम (Designation): *
                    </label>
                    <select
                      value={newOfficialData.designation || ''}
                      onChange={(e) => setNewOfficialData({...newOfficialData, designation: e.target.value})}
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none bg-white font-medium text-xs"
                    >
                      <option value="" disabled>-- पदनाम चुनें --</option>
                      {designations.map((d, dIdx) => (
                        <option key={dIdx} value={d}>{d}</option>
                      ))}
                      {!designations.includes(newOfficialData.designation) && newOfficialData.designation && (
                        <option value={newOfficialData.designation}>{newOfficialData.designation}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      दूरभाष / मोबाइल (Phone):
                    </label>
                    <input
                      type="text"
                      value={newOfficialData.phone}
                      onChange={(e) => setNewOfficialData({...newOfficialData, phone: e.target.value})}
                      placeholder="उदा. 98XXXXXXXX / 204"
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={officialActionLoading}
                    className="px-4 py-2 bg-rajbhasha-navy hover:bg-slate-800 text-white font-semibold rounded-lg text-xs flex items-center space-x-1.5 shadow transition disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-400" />
                    <span>{officialActionLoading ? 'जोड़ा जा रहा है...' : 'अनुभाग में जोड़ें (+ Add Official)'}</span>
                  </button>
                </div>
              </form>

              {/* Existing Officials Table / List */}
              <div>
                <h4 className="font-bold text-slate-800 mb-2 flex items-center justify-between">
                  <span>वर्तमान पदस्थापित सदस्य ({activeSectionForOfficials.officials?.length || 0}):</span>
                  {activeSectionForOfficials.sao_name && (
                    <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      एसएओ: <strong>{activeSectionForOfficials.sao_name}</strong>
                    </span>
                  )}
                </h4>

                {(!activeSectionForOfficials.officials || activeSectionForOfficials.officials.length === 0) ? (
                  <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-600">इस अनुभाग में अभी कोई अधिकारी/कर्मचारी सूची दर्ज नहीं है।</p>
                    <p className="text-[11px] text-slate-400 mt-1">ऊपर दिए गए फॉर्म से आप जितने चाहें उतने अधिकारी व कर्मचारी जोड़ सकते हैं।</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2 w-10 text-center">क्र.</th>
                          <th className="px-3 py-2">अधिकारी / कर्मचारी का नाम</th>
                          <th className="px-3 py-2">पदनाम</th>
                          <th className="px-3 py-2">संपर्क / फोन</th>
                          <th className="px-3 py-2 text-right">कार्रवाई</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeSectionForOfficials.officials.map((off, oIdx) => (
                          <tr key={off.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2 text-center text-slate-400 font-mono">{oIdx + 1}</td>
                            <td className="px-3 py-2 font-bold text-slate-900 font-devanagari text-[12.5px]">
                              {off.name}
                            </td>
                            <td className="px-3 py-2">
                              <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-medium text-[11px] border border-slate-200">
                                {off.designation || 'कर्मचारी'}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              {off.phone ? (
                                <div className="flex items-center space-x-1">
                                  <Phone className="w-3 h-3 text-emerald-500" />
                                  <span>{off.phone}</span>
                                </div>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleQuickDeleteOfficial(off.id, off.name)}
                                disabled={officialActionLoading}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
                                title="हटाएं"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsOfficialsModalOpen(false)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition cursor-pointer"
              >
                बंद करें (Close)
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Designations Directory Modal */}
      {isDesignationsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col text-xs">
            {/* Header */}
            <div className="bg-rajbhasha-navy text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-rajbhasha-saffron">
              <div className="flex items-center space-x-2">
                <Briefcase className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="font-bold text-sm text-white">
                    कार्यालयीन स्वीकृत पदनाम निर्देशिका (Sanctioned Designations)
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    लेखा परीक्षा कार्यालय के समस्त स्वीकृत 15 पदनाम संवर्ग
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsDesignationsModalOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Add New Designation Form */}
              <form onSubmit={handleCreateNewDesignation} className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={newDesignationName}
                  onChange={(e) => setNewDesignationName(e.target.value)}
                  placeholder="नया पदनाम दर्ज करें (उदा. कनिष्ठ लेखापरीक्षक)..."
                  className="flex-1 p-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-1 focus:ring-rajbhasha-navy focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={designationSubmitting}
                  className="px-3.5 py-2 bg-rajbhasha-navy hover:bg-slate-800 text-white font-semibold rounded-lg text-xs flex items-center space-x-1 shadow transition disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>{designationSubmitting ? 'जोड़ा जा रहा है...' : 'पदनाम जोड़ें'}</span>
                </button>
              </form>

              {/* Designations Grid / Badges */}
              <div>
                <h4 className="font-bold text-slate-800 mb-2 flex items-center justify-between">
                  <span>वर्तमान स्वीकृत पदनाम सूची ({designations.length}):</span>
                  <span className="text-[10.5px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                    100% स्वीकृत संवर्ग
                  </span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {designations.map((des, dIdx) => (
                    <div 
                      key={dIdx} 
                      className="p-2.5 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 transition flex items-center space-x-2"
                    >
                      <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        {dIdx + 1}
                      </span>
                      <span className="font-devanagari font-bold text-slate-900 text-[12.5px] truncate">
                        {des}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsDesignationsModalOpen(false)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition cursor-pointer"
              >
                बंद करें (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {allocationToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-2.5 border border-amber-400 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{allocationToast}</span>
        </div>
      )}

      {/* Interactive Drag & Drop Allocation Studio Modal */}
      {isAllocationStudioOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full border border-slate-200 overflow-hidden h-[94vh] flex flex-col text-xs">
            
            {/* Header */}
            <div className="bg-rajbhasha-navy text-white px-5 py-3 flex items-center justify-between border-b-2 border-rajbhasha-saffron shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center shadow">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <span>ड्रैग एंड ड्रॉप अनुभाग स्टाफ आवंटन (Staff Allocation Studio)</span>
                    <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded text-[10.5px] font-mono">
                      149 कार्मिक पूल
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    बाईं ओर से किसी भी अधिकारी/कर्मचारी कार्ड को खींचकर (Drag) दाईं ओर के अनुभाग क्षेत्र में छोड़ें (Drop)।
                  </p>
                </div>
              </div>

              {/* Section Quick Switcher in Header */}
              <div className="flex items-center space-x-2">
                <div className="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
                  <button
                    onClick={() => {
                      const idx = sections.findIndex(s => s.id === selectedAllocSectionId);
                      const prevIdx = idx > 0 ? idx - 1 : sections.length - 1;
                      if (sections[prevIdx]) setSelectedAllocSectionId(sections[prevIdx].id);
                    }}
                    className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition cursor-pointer"
                    title="पिछला अनुभाग"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <select
                    value={selectedAllocSectionId || (sections[0]?.id || '')}
                    onChange={(e) => setSelectedAllocSectionId(parseInt(e.target.value))}
                    className="bg-transparent text-white font-bold text-xs px-2 py-1 focus:outline-none cursor-pointer"
                  >
                    {sections.map(s => (
                      <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                        {s.name_hi} ({s.officials?.length || 0} सदस्य)
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => {
                      const idx = sections.findIndex(s => s.id === selectedAllocSectionId);
                      const nextIdx = idx < sections.length - 1 ? idx + 1 : 0;
                      if (sections[nextIdx]) setSelectedAllocSectionId(sections[nextIdx].id);
                    }}
                    className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition cursor-pointer"
                    title="अगला अनुभाग"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button 
                  onClick={() => setIsAllocationStudioOpen(false)}
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition cursor-pointer ml-2"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Studio Workspace: 2 Columns */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
              
              {/* LEFT COLUMN: Master Staff Pool (149 Officials) */}
              <div className="w-full md:w-1/2 flex flex-col border-r border-slate-200 bg-slate-50/60 p-4 overflow-hidden">
                
                {/* Search & Stats Bar */}
                <div className="space-y-2.5 shrink-0 mb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5">
                      <Users className="w-4 h-4 text-indigo-600" />
                      <span className="font-bold text-slate-800 text-xs">
                        कार्यालयीन कार्मिक निर्देशिका (Master Staff Pool):
                      </span>
                    </div>
                    <span className="bg-indigo-100 text-indigo-800 text-[10.5px] font-bold px-2 py-0.5 rounded-full font-mono">
                      {staffPool.length} कार्मिक
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={staffSearchQuery}
                      onChange={(e) => setStaffSearchQuery(e.target.value)}
                      placeholder="नाम या पदनाम से खोजें (उदा. शुभा, लेखापरीक्षक)..."
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-rajbhasha-navy focus:outline-none"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    {staffSearchQuery && (
                      <button 
                        onClick={() => setStaffSearchQuery('')}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Filter Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10.5px] no-scrollbar">
                    {['सभी', 'वरिष्ठ लेखापरीक्षा अधिकारी', 'सहायक लेखापरीक्षा अधिकारी', 'पर्यवेक्षक', 'लेखापरीक्षक', 'डीईओ', 'लिपिक', 'बहुकार्यकर्मी'].map((desFilter) => (
                      <button
                        key={desFilter}
                        onClick={() => setStaffDesignationFilter(desFilter)}
                        className={`px-2 py-1 rounded-md whitespace-nowrap transition cursor-pointer font-medium ${
                          staffDesignationFilter === desFilter
                            ? 'bg-rajbhasha-navy text-white shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {desFilter}
                      </button>
                    ))}
                  </div>

                  {/* Assignment Status Filter */}
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/80">
                    <span className="text-slate-500 font-medium">आवंटन स्थिति:</span>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => setStaffAssignedFilter('all')}
                        className={`px-2 py-0.5 rounded text-[10.5px] cursor-pointer ${
                          staffAssignedFilter === 'all' ? 'bg-slate-800 text-white font-bold' : 'text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        सभी
                      </button>
                      <button
                        onClick={() => setStaffAssignedFilter('unassigned')}
                        className={`px-2 py-0.5 rounded text-[10.5px] cursor-pointer ${
                          staffAssignedFilter === 'unassigned' ? 'bg-blue-600 text-white font-bold' : 'text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        केवल गैर-आवंटित
                      </button>
                      <button
                        onClick={() => setStaffAssignedFilter('assigned')}
                        className={`px-2 py-0.5 rounded text-[10.5px] cursor-pointer ${
                          staffAssignedFilter === 'assigned' ? 'bg-emerald-700 text-white font-bold' : 'text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        पहले से आवंटित
                      </button>
                    </div>
                  </div>
                </div>

                {/* Draggable Staff Cards List */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {loadingStaffPool ? (
                    <div className="text-center py-12 text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-500" />
                      <span>कार्मिक सूची लोड हो रही है...</span>
                    </div>
                  ) : filteredStaffPool.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-200 text-slate-400">
                      <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold text-slate-600">कोई कर्मचारी नहीं मिला</p>
                      <p className="text-[11px] text-slate-400 mt-1">फ़िल्टर या खोज शब्द बदलकर देखें</p>
                    </div>
                  ) : (
                    filteredStaffPool.map((staff) => {
                      const activeSec = sections.find(s => s.id === selectedAllocSectionId) || sections[0];
                      const isAlreadyInActiveSec = activeSec?.officials?.some(o => o.name === staff.name_hi);
                      const isCurrentlyDragged = draggedStaff?.id === staff.id;

                      return (
                        <div
                          key={staff.id}
                          draggable={true}
                          onDragStart={(e) => handleDragStart(e, staff)}
                          onDragEnd={handleDragEnd}
                          className={`group bg-white rounded-xl p-2.5 border transition select-none flex items-center justify-between gap-2 shadow-2xs hover:shadow-md cursor-grab active:cursor-grabbing ${
                            isCurrentlyDragged
                              ? 'opacity-50 ring-2 ring-amber-400 bg-amber-50'
                              : isAlreadyInActiveSec 
                              ? 'border-emerald-300 bg-emerald-50/30' 
                              : 'border-slate-200 hover:border-amber-400 hover:bg-amber-50/20'
                          }`}
                          title="🎯 इसे खींचकर (Drag) दाईं ओर अनुभाग में छोड़ें"
                        >
                          <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                            <div className="text-slate-300 group-hover:text-amber-500 transition shrink-0 p-1">
                              <GripVertical className="w-4 h-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center space-x-2">
                                <span className="font-bold text-slate-900 font-devanagari text-[12.5px] truncate">
                                  {staff.name_hi}
                                </span>
                                {staff.service_status && staff.service_status !== 'Active' && (
                                  <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold border ${
                                    staff.service_status === 'On Deputation'
                                      ? 'bg-purple-50 text-purple-800 border-purple-200'
                                      : staff.service_status === 'Retired'
                                      ? 'bg-slate-200 text-slate-800 border-slate-300'
                                      : staff.service_status === 'Technically Resigned'
                                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                                      : 'bg-orange-50 text-orange-800 border-orange-200'
                                  }`}>
                                    {staff.service_status === 'On Deputation' ? 'प्रतिनियुक्ति' : staff.service_status === 'Retired' ? 'सेवानिवृत्त' : staff.service_status === 'Technically Resigned' ? 'तकनीकी त्यागपत्र' : 'स्थानांतरित'}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center space-x-1.5 mt-0.5">
                                <span className={`inline-block px-1.5 py-0.2 rounded text-[10px] border ${getDesignationBadgeClass(staff.designation)}`}>
                                  {staff.designation}
                                </span>

                                {isAlreadyInActiveSec ? (
                                  <span className="text-[9.5px] text-emerald-700 bg-emerald-100/80 px-1.5 py-0.2 rounded font-semibold flex items-center gap-0.5">
                                    <Check className="w-2.5 h-2.5" />
                                    <span>इस अनुभाग में</span>
                                  </span>
                                ) : staff.is_assigned ? (
                                  <span className="text-[9.5px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded truncate max-w-[120px]" title={staff.assigned_section_name}>
                                    📍 {staff.assigned_section_name}
                                  </span>
                                ) : (
                                  <span className="text-[9.5px] text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded font-medium">
                                    🟢 उपलब्ध
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Quick 1-Click Action Button */}
                          <div className="shrink-0">
                            {isAlreadyInActiveSec ? (
                              <button
                                type="button"
                                onClick={() => handleUnassignStaff(activeSec?.id, staff.name_hi)}
                                className="px-2 py-1 text-[10.5px] font-semibold text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 rounded-lg transition cursor-pointer"
                                title="इस अनुभाग से हटाएं"
                              >
                                हटाएं
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAssignStaff(activeSec?.id, staff)}
                                className="px-2.5 py-1 text-[10.5px] font-bold text-amber-700 hover:text-white hover:bg-amber-600 bg-amber-50 border border-amber-300 rounded-lg transition flex items-center space-x-1 shadow-2xs cursor-pointer"
                                title="इस अनुभाग में आवंटित करें"
                              >
                                <span>+ जोड़ें</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200 text-[10.5px] text-slate-500 flex justify-between items-center shrink-0">
                  <span>💡 किसी भी कार्ड को खींचकर (Drag) दाईं ओर छोड़ें</span>
                  <span className="font-mono">{filteredStaffPool.length} दिखाए गए</span>
                </div>
              </div>

              {/* RIGHT COLUMN: Active Section Target & Assigned Members */}
              {(() => {
                const activeSec = sections.find(s => s.id === selectedAllocSectionId) || sections[0];
                const activeOfficials = activeSec?.officials || [];

                return (
                  <div className="w-full md:w-1/2 flex flex-col p-4 bg-white overflow-hidden">
                    
                    {/* Active Section Info Card */}
                    <div className="bg-gradient-to-r from-slate-900 to-rajbhasha-navy text-white rounded-xl p-3.5 shadow-sm mb-3 shrink-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center space-x-2">
                            <Building2 className="w-4 h-4 text-amber-400" />
                            <h4 className="font-bold text-sm text-white font-devanagari">
                              {activeSec?.name_hi}
                            </h4>
                            {activeSec?.section_code && (
                              <span className="bg-amber-400 text-slate-900 font-mono font-bold px-1.5 py-0.2 rounded text-[10px]">
                                {activeSec.section_code}
                              </span>
                            )}
                          </div>
                          {activeSec?.name_en && (
                            <p className="text-[11px] text-slate-300 mt-0.5 italic">{activeSec.name_en}</p>
                          )}
                        </div>

                        <div className="text-right">
                          <span className="inline-block px-2.5 py-1 bg-white/10 rounded-lg text-amber-300 font-bold font-mono text-xs">
                            {activeOfficials.length} सदस्य
                          </span>
                        </div>
                      </div>

                      {/* Supervisory Officers row */}
                      <div className="mt-2.5 pt-2 border-t border-white/15 grid grid-cols-2 gap-2 text-[10.5px]">
                        <div>
                          <span className="text-slate-400">एसएओ (SAO): </span>
                          <span className="font-semibold text-amber-300">
                            {activeSec?.sao_name || 'नामित नहीं'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400">एएओ (AAO): </span>
                          <span className="font-semibold text-indigo-300">
                            {activeSec?.aao_name || 'नामित नहीं'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Section Switcher / Direct Drop Strip for All Sections */}
                    <div className="mb-2 shrink-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Layers className="w-3 h-3 text-indigo-500" />
                          <span>सभी 25 अनुभाग (क्लिक करें या सीधे ड्रॉप करें):</span>
                        </span>
                      </div>
                      <div className="flex gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
                        {sections.map(s => {
                          const isCur = s.id === (activeSec?.id);
                          const isHovered = dragHoveredSectionId === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedAllocSectionId(s.id)}
                              onDragEnter={(e) => handleTableRowDragEnter(e, s.id)}
                              onDragOver={(e) => handleTableRowDragOver(e, s.id)}
                              onDragLeave={(e) => handleTableRowDragLeave(e, s.id)}
                              onDrop={(e) => handleTableRowDrop(e, s.id)}
                              className={`px-2.5 py-1 rounded-lg border text-left whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1.5 shrink-0 ${
                                isHovered
                                  ? 'bg-amber-400 text-slate-900 border-amber-600 scale-105 font-bold shadow-md'
                                  : isCur
                                  ? 'bg-rajbhasha-navy text-white border-rajbhasha-navy font-bold shadow-xs'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                              }`}
                              title={`क्लिक करके '${s.name_hi}' चुनें अथवा सीधे इस पर कार्ड खींचकर छोड़ें`}
                            >
                              <span className="font-devanagari">{s.name_hi}</span>
                              <span className={`text-[9.5px] px-1 py-0.2 rounded font-mono ${isCur ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'}`}>
                                {s.officials?.length || 0}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Interactive Drag & Drop Target Zone */}
                    <div
                      onDragEnter={handleDragEnter}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDropOnActiveSection}
                      className={`rounded-2xl border-2 border-dashed p-4 text-center transition-all duration-200 mb-3 shrink-0 flex flex-col items-center justify-center ${
                        isDropTargetHovered
                          ? 'border-emerald-500 bg-emerald-50 shadow-xl scale-[1.01]'
                          : draggedStaff
                          ? 'border-amber-500 bg-amber-50/80 ring-4 ring-amber-300/40 animate-pulse'
                          : 'border-slate-300 hover:border-amber-400 bg-slate-50/70'
                      }`}
                    >
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center pointer-events-none transition-transform ${
                        isDropTargetHovered 
                          ? 'bg-emerald-600 text-white scale-110 animate-bounce' 
                          : draggedStaff 
                          ? 'bg-amber-500 text-white scale-105 shadow-md' 
                          : 'bg-white text-amber-600 shadow-sm'
                      }`}>
                        <Target className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold text-slate-800 text-xs mt-2 pointer-events-none">
                        {isDropTargetHovered 
                          ? '🎉 यहाँ छोड़ें (Drop to Assign Now)!' 
                          : draggedStaff 
                          ? `🎯 '${activeSec?.name_hi || 'अनुभाग'}' में जोड़ने के लिए यहाँ छोड़ें` 
                          : 'अधिकारी कार्ड यहाँ खींचकर (Drag) छोड़ें (Drop)'}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 pointer-events-none">
                        {draggedStaff 
                          ? `छोड़ते ही '${draggedStaff.name_hi}' इस अनुभाग में पदस्थापित हो जाएंगे।` 
                          : `बाईं ओर से किसी भी अधिकारी कार्ड को खींचकर यहाँ छोड़ें, अथवा कार्ड पर '+ जोड़ें' दबाएं।`}
                      </p>
                    </div>

                    {/* Assigned Officials List */}
                    <div className="flex-1 overflow-y-auto pr-1 flex flex-col">
                      <div className="flex items-center justify-between mb-2 shrink-0">
                        <span className="font-bold text-slate-800 text-xs">
                          वर्तमान आवंटित सदस्य सूची ({activeOfficials.length}):
                        </span>
                        {activeOfficials.length > 0 && (
                          <span className="text-[10px] text-slate-400">
                            आवंटन क्रम अनुसार
                          </span>
                        )}
                      </div>

                      {activeOfficials.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400">
                          <Users className="w-10 h-10 text-slate-300 mb-2" />
                          <p className="font-semibold text-slate-600 text-xs">
                            इस अनुभाग में अभी कोई सदस्य आवंटित नहीं है
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                            ऊपर दिए गए बॉक्स में बाईं ओर की सूची से अधिकारियों को ड्रैग करके ड्रॉप करें।
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1.5 flex-1 overflow-y-auto pr-1">
                          {activeOfficials.map((off, oIdx) => (
                            <div
                              key={off.id}
                              className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xs hover:border-slate-300 transition"
                            >
                              <div className="flex items-center space-x-2.5 min-w-0">
                                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                                  {oIdx + 1}
                                </span>

                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 font-devanagari text-[12.5px] truncate">
                                    {off.name}
                                  </div>
                                  <div className="flex items-center space-x-1.5 mt-0.5">
                                    <span className={`inline-block px-1.5 py-0.2 rounded text-[10px] border ${getDesignationBadgeClass(off.designation)}`}>
                                      {off.designation || 'कर्मचारी'}
                                    </span>
                                    {off.phone && (
                                      <span className="text-[10px] text-slate-500">
                                        📞 {off.phone}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleUnassignStaff(activeSec?.id, off.name)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0"
                                title="आवंटन निरस्त करें"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right Panel Bottom Controls */}
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between shrink-0">
                      <div className="text-[11px] text-slate-500">
                        कुल अनुभाग: <strong className="text-slate-800">{sections.length}</strong>
                      </div>
                      <button
                        onClick={() => setIsAllocationStudioOpen(false)}
                        className="px-4 py-1.5 bg-rajbhasha-navy hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition cursor-pointer"
                      >
                        पूर्ण (Done)
                      </button>
                    </div>

                  </div>
                );
              })()}

            </div>

          </div>
        </div>
      )}

      {/* Datalist for Sanctioned Designations */}
      <datalist id="audit-designations-list">
        {designations.map((d, dIdx) => (
          <option key={dIdx} value={d} />
        ))}
      </datalist>

    </div>
  );
};