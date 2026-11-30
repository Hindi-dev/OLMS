import React, { useState, useEffect } from 'react';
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
  Briefcase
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
      setSections(data);

      // Keep activeSectionForOfficials in sync if open
      if (activeSectionForOfficials) {
        const refreshed = data.find(s => s.id === activeSectionForOfficials.id);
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

      {/* Sections Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden text-xs">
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
                  <tr key={sec.id} className="hover:bg-slate-50/80 transition">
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

      {/* Datalist for Sanctioned Designations */}
      <datalist id="audit-designations-list">
        {designations.map((d, dIdx) => (
          <option key={dIdx} value={d} />
        ))}
      </datalist>

    </div>
  );
};