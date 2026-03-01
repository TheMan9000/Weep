import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/contexts/UserContext';
import { ArrowLeft, User, Car, Globe, Bell, HelpCircle, FileText, LogOut, ChevronRight } from 'lucide-react';

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { logout } = useUser();

  const handleSettingClick = (setting) => {
    toast({
      title: '🚧 Settings coming soon!',
      description: `${setting} will be available in the next update`,
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/find-ride');
  };

  const settingsSections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Edit Profile', action: 'Edit Profile' },
        { icon: Car, label: 'Manage Car', action: 'Manage Car' }
      ]
    },
    {
      title: 'Preferences',
      items: [
        { icon: Globe, label: 'Language', action: 'Language' },
        { icon: Bell, label: 'Notifications', action: 'Notifications' }
      ]
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help & Support', action: 'Help & Support' },
        { icon: FileText, label: 'Terms & Legal', action: 'Terms & Legal' }
      ]
    }
  ];

  return (
    <>
      <Helmet>
        <title>Settings - Weep</title>
        <meta name="description" content="Manage your Weep settings" />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2]">
        <div className="bg-[#FFD43B] px-6 py-6 flex items-center gap-4 shadow-md">
          <button onClick={() => navigate(-1)}>
            <ArrowLeft className="w-6 h-6 text-[#1C1C1C]" />
          </button>
          <h1 className="text-xl font-bold text-[#1C1C1C]">Settings</h1>
        </div>

        <div className="px-6 mt-6 space-y-6">
          {settingsSections.map((section, idx) => (
            <div key={idx} className="bg-white rounded-3xl overflow-hidden shadow-md">
              <div className="px-6 py-3 bg-[#F2F2F2]">
                <h2 className="text-sm font-semibold text-[#1C1C1C]/60 uppercase">{section.title}</h2>
              </div>
              <div className="divide-y divide-[#1C1C1C]/10">
                {section.items.map((item, itemIdx) => (
                  <button
                    key={itemIdx}
                    onClick={() => handleSettingClick(item.action)}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#F2F2F2]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {React.createElement(item.icon, { className: "w-5 h-5 text-[#1C1C1C]/60" })}
                      <span className="text-[#1C1C1C] font-medium">{item.label}</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#1C1C1C]/40" />
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="bg-white rounded-3xl p-6 shadow-md">
            <h3 className="font-semibold text-[#1C1C1C] mb-3">Legal Notice</h3>
            <p className="text-sm text-[#1C1C1C]/70 leading-relaxed">
              Weep facilitates cost-sharing, not transport services. Payments occur directly between users. Users must verify identity for safety.
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="w-full bg-white rounded-3xl p-4 shadow-md flex items-center justify-center gap-3 text-red-600 font-semibold hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Log Out
          </button>
        </div>
      </div>
    </>
  );
};

export default Settings;