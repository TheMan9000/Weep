import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import MainLayout from '@/components/MainLayout';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/contexts/UserContext';
import { useBookings } from '@/contexts/BookingsContext';
import { useTrips } from '@/contexts/TripsContext';
import { supabase } from '@/lib/supabase';
import { 
  Settings as SettingsIcon, CheckCircle, Mail, Phone, 
  Loader2, Car, User, Sparkles, Heart, Plus, Trash2, X,
  Edit2, Upload, Star, CheckCircle2
} from 'lucide-react';

const POPULAR_MAKES = [
  "Audi", "BMW", "Chevrolet", "Citroen", "Dacia", "Fiat", "Ford", "Honda", "Hyundai", "Kia", "Lexus", "Mazda", "Mercedes-Benz", "Nissan", "Opel", "Peugeot", "Renault", "Saab", "Skoda", "Subaru", "Tesla", "Toyota", "Volkswagen", "Volvo"
];

const PREFERENCE_OPTIONS = [
  { id: 'women_only', label: 'Tik moterys', desc: 'Kelionė skirta tik moterims' },
  { id: 'quiet_trip', label: 'Tyli kelionė', desc: 'Be pokalbių / ramus važiavimas' },
  { id: 'no_smoking', label: 'Nerūkoma', desc: 'Rūkyti draudžiama (smoke-free)' },
  { id: 'iqos_friendly', label: 'IQOS draugiška', desc: 'Leidžiama naudoti IQOS' },
  { id: 'kids_friendly', label: 'Tinka su vaikais', desc: 'Galima keliauti su nepilnamečiais' },
  { id: 'disabled_friendly', label: 'Pritaikyta neįgaliesiems', desc: 'Patogu neįgaliesiems' },
  { id: 'pet_friendly', label: 'Galima su augintiniais', desc: 'Leidžiami gyvūnai' },
  { id: 'food_allowed', label: 'Galima valgyti / gerti', desc: 'Leidžiama užkąsti kelionės metu' },
  { id: 'luggage_space', label: 'Vieta bagažui', desc: 'Yra vietos didesniam bagažui' },
  { id: 'bank_transfer', label: 'Apmokėjimas pavedimu', desc: 'Apmokėjimo tipas' }
];

const Profile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { user, userRole, toggleRole, logout, loading } = useUser();
  const { bookings } = useBookings(); 
  const { trips: allTrips } = useTrips(); 

  const [profile, setProfile] = useState({ full_name: '', phone: '', bio: '', role: 'passenger', avatar_url: '' });
  const [profileLoading, setProfileLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('about');

  const [cars, setCars] = useState([]);
  const [isAddingCar, setIsAddingCar] = useState(false);
  const [editingCarId, setEditingCarId] = useState(null);
  const [models, setModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [showCustomModelInput, setShowCustomModelInput] = useState(false);
  const [customModelText, setCustomModelText] = useState('');

  const [newCar, setNewCar] = useState({ brand: '', model: '', year: '', photo: '' });

  const [preferences, setPreferences] = useState({
    women_only: false,
    quiet_trip: false,
    no_smoking: true,
    iqos_friendly: false,
    disabled_friendly: false,
    pet_friendly: false,
    autoAccept: false
  });

  const defaultCarPhoto = "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=400";
  const currentYear = new Date().getFullYear();
  const yearsList = Array.from({ length: currentYear - 1979 }, (_, i) => currentYear - i);

  const myBookedCount = bookings.length;
  const myOfferedCount = allTrips.filter(t => t.driverId === user?.id).length;

  useEffect(() => {
    if (!newCar.brand) {
      setModels([]);
      return;
    }
    const fetchModels = async () => {
      setLoadingModels(true);
      try {
        const response = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/getmodelsformake/${newCar.brand}?format=json`);
        if (response.ok) {
          const data = await response.json();
          const uniqueModels = [...new Set((data.Results || []).map(r => r.Model_Name.trim()))].sort();
          setModels(uniqueModels);
        } else {
          setModels([]);
        }
      } catch (err) {
        setModels([]);
      } finally {
        setLoadingModels(false);
      }
    };
    fetchModels();
  }, [newCar.brand]);

  useEffect(() => {
    if (!loading && !user) navigate('/find-ride');
  }, [loading, user]);

  useEffect(() => {
    if (location.state?.activeTab) setActiveSubTab(location.state.activeTab);
  }, [location]);

  useEffect(() => {
    const getProfileAndDetails = async () => {
      try {
        setProfileLoading(true);
        if (!user) return; 

        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (data) {
          setProfile({
            full_name: data.full_name || '',
            phone: data.phone || '',
            bio: data.bio || '',
            role: data.role || 'passenger',
            avatar_url: data.avatar_url || ''
          });
        }

        const savedCars = localStorage.getItem(`weep_user_cars_${user.id}`);
        if (savedCars) setCars(JSON.parse(savedCars));

        const savedPrefs = localStorage.getItem('weep_default_preferences');
        if (savedPrefs) setPreferences(JSON.parse(savedPrefs));

      } catch (error) {
        console.error(error);
      } finally {
        setProfileLoading(false);
      }
    };
    if (user) getProfileAndDetails();
  }, [user]);

  const updateProfile = async () => {
    if (!user) return;
    try {
      setSaving(true);
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          full_name: profile.full_name,
          phone: profile.phone,
          bio: profile.bio,
          role: profile.role,
          avatar_url: profile.avatar_url,
          updated_at: new Date(),
        });
      if (error) throw error;
      toast({ title: "Atnaujinta", description: "Profilis išsaugotas sėkmingai!" });
      setIsEditing(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Klaida", description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleProfilePicChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(img.width, 300);
        canvas.height = Math.min(img.height, 300);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setProfile(prev => ({ ...prev, avatar_url: canvas.toDataURL('image/jpeg', 0.8) }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleCarFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(img.width, 400);
        canvas.height = Math.min(img.height, 300);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setNewCar(prev => ({ ...prev, photo: canvas.toDataURL('image/jpeg', 0.7) }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleModelChange = (e) => {
    const val = e.target.value;
    if (val === 'Kita (įrašyti)') {
      setShowCustomModelInput(true);
      setNewCar(prev => ({ ...prev, model: '' }));
    } else {
      setShowCustomModelInput(false);
      setNewCar(prev => ({ ...prev, model: val }));
    }
  };

  const handleToggleRole = async () => {
    const newRole = userRole === 'passenger' ? 'driver' : 'passenger';
    try {
      await supabase.from('profiles').update({ role: newRole }).eq('id', user.id);
      toggleRole();
      toast({ title: 'Vaidmuo pakeistas!' });
    } catch (err) {}
  };

  const handleCarSubmit = (e) => {
    e.preventDefault();
    const finalModel = showCustomModelInput ? customModelText : newCar.model;

    if (!newCar.brand || !finalModel || !newCar.year) {
      toast({ variant: "destructive", title: "Trūksta duomenų" });
      return;
    }

    const carDataToSave = { ...newCar, model: finalModel };
    let updatedCars;
    if (editingCarId) {
      updatedCars = cars.map(c => c.id === editingCarId ? { ...c, ...carDataToSave } : c);
    } else {
      updatedCars = [...cars, { ...carDataToSave, id: Date.now().toString() }];
    }

    setCars(updatedCars);
    localStorage.setItem(`weep_user_cars_${user.id}`, JSON.stringify(updatedCars));
    setNewCar({ brand: '', model: '', year: '', photo: '' });
    setIsAddingCar(false);
    setEditingCarId(null);
    toast({ title: "Automobilis išsaugotas!" });
  };

  const handleEditCarClick = (car) => {
    setNewCar({ brand: car.brand, model: car.model, year: car.year || '', photo: car.photo || '' });
    setEditingCarId(car.id);
    setIsAddingCar(true);
  };

  const handlePreferenceChange = (key, value) => {
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    localStorage.setItem('weep_default_preferences', JSON.stringify(updated));
    toast({ title: "Nustatymai išsaugoti" });
  };

  const handleDeleteCar = (carId) => {
    const updated = cars.filter(c => c.id !== carId);
    setCars(updated);
    localStorage.setItem(`weep_user_cars_${user.id}`, JSON.stringify(updated));
    toast({ title: "Automobilis pašalintas." });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/find-ride');
  };

  if (loading || (profileLoading && user)) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F2F2F2]">
            <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]" />
        </div>
    );
  }

  return (
    <>
      <Helmet><title>Profilis - Weep</title></Helmet>
      <MainLayout>
        <div className="min-h-screen bg-[#F2F2F2] pb-24">
          <div className="bg-[#FFD43B] px-6 py-8 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white border-2 border-white flex items-center justify-center text-xl font-bold text-gray-500 overflow-hidden shadow-sm">
                 {profile.avatar_url ? (
                   <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                 ) : (
                   profile.full_name ? profile.full_name[0].toUpperCase() : 'U'
                 )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#1C1C1C]">Mano Profilis</h1>
                <p className="text-xs text-[#1C1C1C]/75">{user?.email}</p>
              </div>
            </div>
          </div>

          <div className="max-w-3xl mx-auto px-4 md:px-6 mt-6">
            <div className="grid grid-cols-4 gap-1 bg-white p-1 rounded-2xl shadow-sm mb-6">
              <button onClick={() => setActiveSubTab('about')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'about' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><User className="w-4 h-4" /> About</button>
              <button onClick={() => setActiveSubTab('cars')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'cars' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><Car className="w-4 h-4" /> Auto</button>
              <button onClick={() => setActiveSubTab('preferences')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'preferences' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><Sparkles className="w-4 h-4" /> Vibe</button>
              <button onClick={() => setActiveSubTab('settings')} className={`py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 ${activeSubTab === 'settings' ? 'bg-[#FFD43B] text-[#1C1C1C]' : 'text-gray-500'}`}><SettingsIcon className="w-4 h-4" /></button>
            </div>

            <AnimatePresence mode="wait">
              {activeSubTab === 'about' && (
                <motion.div key="about" className="space-y-6">
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                    {isEditing ? (
                      <div className="space-y-6 text-left">
                        <h3 className="font-bold text-lg text-[#1C1C1C] flex items-center gap-2">
                           <Edit2 className="w-5 h-5 text-[#FFD43B]" /> Redaguoti profilį
                        </h3>
                        
                        <div className="space-y-4">
                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1 flex items-center gap-1">
                               <Upload className="w-3.5 h-3.5" /> Profilio nuotrauka
                            </Label>
                            <div className="flex items-center gap-3 mt-1">
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={handleProfilePicChange} 
                                id="profile-image-upload" 
                                className="hidden" 
                              />
                              <label 
                                htmlFor="profile-image-upload" 
                                className="flex items-center justify-center gap-2 h-11 px-4 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:bg-gray-50 text-xs font-bold text-gray-500 transition-colors"
                              >
                                 <Upload className="w-4 h-4" /> {profile.avatar_url ? 'Keisti nuotrauką' : 'Įkelti nuotrauką'}
                              </label>
                              {profile.avatar_url && (
                                <div className="relative">
                                   <img src={profile.avatar_url} alt="Preview" className="w-12 h-12 rounded-xl object-cover border" />
                                   <button 
                                     type="button" 
                                     onClick={() => setProfile(prev => ({ ...prev, avatar_url: '' }))} 
                                     className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5"
                                   >
                                      <X className="w-3 h-3" />
                                   </button>
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1">Vardas, Pavardė</Label>
                            <Input value={profile.full_name} onChange={(e) => setProfile({...profile, full_name: e.target.value})} className="rounded-xl mt-1 h-12 bg-gray-50 border-none px-4" />
                          </div>

                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1">Telefonas</Label>
                            <Input value={profile.phone} onChange={(e) => setProfile({...profile, phone: e.target.value})} className="rounded-xl mt-1 h-12 bg-gray-50 border-none px-4" />
                          </div>

                          <div>
                            <Label className="text-xs font-bold text-gray-500 ml-1">Prisistatymas</Label>
                            <Textarea value={profile.bio} onChange={(e) => setProfile({...profile, bio: e.target.value})} className="rounded-xl mt-1 bg-gray-50 border-none px-4 py-3" rows={4} />
                          </div>
                        </div>

                        <div className="flex gap-2">
                           <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1 rounded-full h-12">Atšaukti</Button>
                           <Button onClick={updateProfile} disabled={saving} className="flex-1 bg-[#1C1C1C] text-white rounded-full h-12 font-bold">{saving ? 'Išsaugoma...' : 'Išsaugoti'}</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex flex-col items-center text-center pb-4 border-b border-gray-100">
                          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-yellow-100 to-yellow-400 border-4 border-white shadow-lg flex items-center justify-center text-2xl font-extrabold text-[#1C1C1C] mb-3 select-none overflow-hidden">
                             {profile.avatar_url ? (
                               <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                             ) : (
                               profile.full_name ? profile.full_name[0].toUpperCase() : 'U'
                             )}
                          </div>
                          <h2 className="text-2xl font-bold text-[#1C1C1C]">{profile.full_name || 'Nenurodytas vardas'}</h2>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                           <div className="bg-gray-50/70 p-3 rounded-2xl text-center border">
                              <Car className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                              <p className="font-extrabold text-lg">{myOfferedCount}</p>
                              <span className="text-[10px] text-gray-400 font-bold uppercase block mt-1">Vairuota</span>
                           </div>
                           <div className="bg-gray-50/70 p-3 rounded-2xl text-center border">
                              <User className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                              <p className="font-extrabold text-lg">{myBookedCount}</p>
                              <span className="text-[10px] text-gray-400 font-bold uppercase block mt-1">Keliauta</span>
                           </div>
                           <div className="bg-gray-50/70 p-3 rounded-2xl text-center border">
                              <Star className="w-5 h-5 text-[#FFD43B] mx-auto mb-1 fill-[#FFD43B]" />
                              <p className="font-extrabold text-lg">5.0</p>
                              <span className="text-[10px] text-gray-400 font-bold uppercase block mt-1">Įvertis</span>
                           </div>
                        </div>

                        <div className="text-left space-y-2">
                           <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Apie mane</p>
                           <p className="text-sm text-gray-700 bg-gray-50/50 p-4 rounded-2xl border italic">{profile.bio ? `"${profile.bio}"` : "Prisistatymo dar neparašėte."}</p>
                        </div>

                        <div className="text-left space-y-3">
                           <p className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Kontaktai</p>
                           <div className="space-y-2">
                              <div className="flex items-center justify-between bg-gray-50/50 p-3.5 rounded-2xl border">
                                 <div className="flex items-center gap-3">
                                    <div className="p-2 bg-green-100/50 rounded-xl text-green-600"><Mail className="w-4 h-4" /></div>
                                    <p className="text-sm font-semibold text-gray-800">{user?.email}</p>
                                 </div>
                                 <CheckCircle className="w-5 h-5 text-green-600 fill-green-50 shrink-0" />
                              </div>
                           </div>
                        </div>

                        <Button onClick={() => setIsEditing(true)} className="w-full bg-[#FFD43B] hover:bg-[#FFD43B]/90 text-[#1C1C1C] rounded-full h-12 font-bold">Redaguoti profilį</Button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'cars' && (
                <motion.div key="cars" className="space-y-6">
                  {isAddingCar ? (
                    <div className="bg-white rounded-3xl p-6 shadow-md border border-gray-100">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-lg">{editingCarId ? 'Redaguoti automobilį' : 'Pridėti automobilį'}</h3>
                        <button onClick={() => { setIsAddingCar(false); setEditingCarId(null); setNewCar({ brand: '', model: '', year: '', photo: '' }); }} className="p-1 hover:bg-gray-100 rounded-full"><X className="w-5 h-5"/></button>
                      </div>
                      
                      <form onSubmit={handleCarSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs font-bold text-gray-500">Markė *</Label>
                            <select value={newCar.brand} onChange={(e) => setNewCar({ ...newCar, brand: e.target.value, model: '' })} className="w-full h-11 bg-gray-50 rounded-xl px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD43B] mt-1" required>
                              <option value="">Pasirinkite markę...</option>
                              {POPULAR_MAKES.map(make => <option key={make} value={make}>{make}</option>)}
                            </select>
                          </div>

                          <div>
                            <Label className="text-xs font-bold text-gray-500">Modelis *</Label>
                            {loadingModels ? (
                              <div className="h-11 bg-gray-50 rounded-xl px-3 flex items-center text-xs text-gray-400">Kraunama...</div>
                            ) : showCustomModelInput ? (
                              <div className="flex gap-2 mt-1">
                                <Input value={customModelText} onChange={e => setCustomModelText(e.target.value)} placeholder="Įrašykite modelį..." className="bg-gray-50 border-none h-11 flex-1 px-4" required />
                                <Button type="button" variant="ghost" size="icon" onClick={() => setShowCustomModelInput(false)} className="h-11 w-11"><X className="w-4 h-4" /></Button>
                              </div>
                            ) : (
                              <select value={newCar.model} onChange={handleModelChange} className="w-full h-11 bg-gray-50 rounded-xl px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD43B] mt-1" required disabled={!newCar.brand}>
                                <option value="">Pasirinkite modelį...</option>
                                {models.map(m => <option key={m} value={m}>{m}</option>)}
                                {newCar.brand && <option value="Kita (įrašyti)">Kita (įrašyti ranka)...</option>}
                              </select>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs font-bold text-gray-500">Metai *</Label>
                            <select value={newCar.year} onChange={(e) => setNewCar({ ...newCar, year: e.target.value })} className="w-full h-11 bg-gray-50 rounded-xl px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD43B] mt-1" required>
                              <option value="">Pasirinkite metus...</option>
                              {yearsList.map(y => <option key={y} value={y}>{y} m.</option>)}
                            </select>
                          </div>

                          <div>
                            <Label className="text-xs font-bold text-gray-500">Automobilio nuotrauka</Label>
                            <div className="flex items-center gap-3 mt-1">
                               <input type="file" accept="image/*" onChange={handleCarFileChange} id="car-image-upload" className="hidden" />
                               <label htmlFor="car-image-upload" className="flex items-center justify-center gap-2 h-11 px-4 border-2 border-dashed rounded-xl cursor-pointer hover:bg-gray-50 text-xs font-bold text-gray-500 transition-colors">
                                  <Upload className="w-4 h-4" /> {newCar.photo ? 'Keisti nuotrauką' : 'Įkelti nuotrauką'}
                               </label>
                               {newCar.photo && <img src={newCar.photo} alt="Preview" className="w-12 h-12 rounded-xl object-cover border" />}
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2 pt-4">
                          <Button type="button" variant="outline" onClick={() => { setIsAddingCar(false); setEditingCarId(null); setNewCar({ brand: '', model: '', year: '', photo: '' }); }} className="flex-1 rounded-full h-12">Atšaukti</Button>
                          <Button type="submit" className="flex-1 bg-[#1C1C1C] text-white rounded-full h-12 font-bold">Išsaugoti</Button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    cars.length < 3 && (
                      <div className="flex justify-end">
                        <Button onClick={() => setIsAddingCar(true)} className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-full font-bold px-5">
                          <Plus className="w-4 h-4 mr-2" /> Pridėti automobilį
                        </Button>
                      </div>
                    )
                  )}

                  <div className="space-y-4">
                    {cars.length === 0 ? (
                      <div className="bg-white rounded-3xl p-10 text-center border">
                        <Car className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="font-bold text-gray-700">Neturite pridėtų automobilių</h3>
                      </div>
                    ) : (
                      cars.map(car => (
                        <div key={car.id} className="bg-white p-4 rounded-3xl shadow-sm border flex justify-between items-center gap-4 animate-in">
                          <div className="flex items-center gap-4">
                            <img src={car.photo || defaultCarPhoto} alt={car.brand} className="w-20 h-14 rounded-2xl object-cover border shadow-xs" />
                            <div className="text-left">
                              <h4 className="font-bold text-lg leading-tight">{car.brand} {car.model}</h4>
                              <p className="text-xs text-gray-500 mt-1">{car.year && `${car.year} m.`}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleEditCarClick(car)}
                              className="rounded-full text-xs h-9 border-gray-200"
                            >
                              <Edit2 className="w-3.5 h-3.5 mr-1" /> Redaguoti
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleDeleteCar(car.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full h-9 w-9"
                            >
                              <Trash2 className="w-5 h-5" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'preferences' && (
                <motion.div key="prefs" className="space-y-6">
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-6">
                    <h3 className="font-bold text-lg border-b pb-3 flex items-center gap-2"><Heart className="w-5 h-5 text-red-500" /> Numatytasis mano kelionių vibe</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {PREFERENCE_OPTIONS.map(pref => (
                        <div 
                          key={pref.id}
                          onClick={() => handlePreferenceChange(pref.id, !preferences[pref.id])}
                          className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${preferences[pref.id] ? 'border-[#FFD43B] bg-yellow-50/10' : 'border-gray-100'}`}
                        >
                          <div className="text-left">
                            <p className="font-bold text-sm">{pref.label}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5">{pref.desc}</p>
                          </div>
                          <Checkbox id={pref.id} checked={!!preferences[pref.id]} />
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'settings' && (
                <motion.div key="settings" className="space-y-6">
                  <div className="bg-white rounded-3xl p-6 shadow-sm border space-y-4">
                     <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl">
                        <div>
                           <p className="font-bold text-left">Aplikacijos vaidmuo ({userRole})</p>
                        </div>
                        <Button onClick={handleToggleRole} className="bg-black text-white rounded-full">Keisti</Button>
                     </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            
            <Button onClick={handleLogout} variant="outline" className="w-full mt-6 bg-white text-red-600 border-red-100 hover:bg-red-50 rounded-full h-12 font-bold shadow-sm">Atsijungti</Button>
          </div>
        </div>
      </MainLayout>
    </>
  );
};

export default Profile;