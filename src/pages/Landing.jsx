import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import MainLayout from '@/components/MainLayout';
import { Search, Car, Leaf, MapPin, Shield, DollarSign } from 'lucide-react';

const Landing = () => {
  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>Veep - Carpooling Made Easy</title>
      </Helmet>
      <MainLayout>
        <div className="relative overflow-hidden bg-[#FFD43B]">
          <div className="max-w-7xl mx-auto px-6 py-20 md:py-32 relative z-10">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-2xl"
            >
              <h1 className="text-5xl md:text-7xl font-bold text-[#1C1C1C] mb-6 tracking-tight leading-[1.1]">
                Share rides,<br/>cut costs,<br/>reduce CO₂.
              </h1>
              <p className="text-xl text-[#1C1C1C]/80 mb-10 font-medium max-w-lg">
                Veep connects drivers with empty seats to passengers looking for a ride. Travel cheaper and greener together.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  onClick={() => navigate('/find-ride')}
                  className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 h-14 rounded-full px-8 text-lg font-bold shadow-xl"
                >
                  Find a ride
                </Button>
                <Button 
                  onClick={() => navigate('/offer-ride')}
                  className="bg-white text-[#1C1C1C] hover:bg-white/90 h-14 rounded-full px-8 text-lg font-bold shadow-xl"
                >
                  Offer a ride
                </Button>
              </div>
            </motion.div>
          </div>
          
          {/* Decorative background element */}
          <div className="absolute right-[-10%] top-[20%] w-[600px] h-[600px] bg-white/20 rounded-full blur-3xl pointer-events-none" />
        </div>

        <div className="max-w-7xl mx-auto px-6 py-24">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-[#1C1C1C] mb-4">How Veep Works</h2>
            <p className="text-gray-500 text-lg">Simple, safe, and efficient carpooling.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-3xl shadow-lg border border-gray-100"
            >
              <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mb-6">
                <Search className="w-7 h-7 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold mb-4">For Passengers</h3>
              <ul className="space-y-4 text-gray-600">
                <li className="flex items-start gap-3">
                   <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-xs mt-0.5">1</div>
                   <span>Search for a ride by entering your destination.</span>
                </li>
                <li className="flex items-start gap-3">
                   <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-xs mt-0.5">2</div>
                   <span>Book a seat instantly or request a ride if none exist.</span>
                </li>
                <li className="flex items-start gap-3">
                   <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-xs mt-0.5">3</div>
                   <span>Travel comfortably and pay a fraction of the usual cost.</span>
                </li>
              </ul>
            </motion.div>

            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-[#1C1C1C] p-8 rounded-3xl shadow-lg text-white"
            >
              <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-6">
                <Car className="w-7 h-7 text-[#FFD43B]" />
              </div>
              <h3 className="text-2xl font-bold mb-4">For Drivers</h3>
              <ul className="space-y-4 text-white/80">
                <li className="flex items-start gap-3">
                   <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[#FFD43B] font-bold text-xs mt-0.5">1</div>
                   <span>Post your trip details in seconds.</span>
                </li>
                <li className="flex items-start gap-3">
                   <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[#FFD43B] font-bold text-xs mt-0.5">2</div>
                   <span>Get matched with passengers looking for your route.</span>
                </li>
                <li className="flex items-start gap-3">
                   <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[#FFD43B] font-bold text-xs mt-0.5">3</div>
                   <span>Save on fuel costs and enjoy the company.</span>
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
        
        <div className="bg-gray-50 py-24">
           <div className="max-w-7xl mx-auto px-6">
              <div className="grid md:grid-cols-3 gap-8 text-center">
                 <div className="p-6">
                    <Shield className="w-12 h-12 mx-auto mb-4 text-[#1C1C1C]" />
                    <h3 className="font-bold text-xl mb-2">Verified Community</h3>
                    <p className="text-gray-500">We check IDs and reviews to ensure safety for everyone.</p>
                 </div>
                 <div className="p-6">
                    <Leaf className="w-12 h-12 mx-auto mb-4 text-green-600" />
                    <h3 className="font-bold text-xl mb-2">Eco-Friendly</h3>
                    <p className="text-gray-500">Every shared ride reduces carbon emissions.</p>
                 </div>
                 <div className="p-6">
                    <DollarSign className="w-12 h-12 mx-auto mb-4 text-[#FFD43B]" />
                    <h3 className="font-bold text-xl mb-2">Affordable</h3>
                    <p className="text-gray-500">No hidden fees. Just fair contribution for fuel.</p>
                 </div>
              </div>
           </div>
        </div>
      </MainLayout>
    </>
  );
};

export default Landing;