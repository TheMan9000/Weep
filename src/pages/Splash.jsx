import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';

const Splash = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/onboarding');
    }, 2500);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <>
      <Helmet>
        <title>Veep - Carpooling Made Easy</title>
        <meta name="description" content="Connect with drivers and passengers for cost-sharing carpool trips" />
      </Helmet>
      <div className="min-h-screen bg-[#FFD43B] flex flex-col items-center justify-center">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-center"
        >
          <img src="https://horizons-cdn.hostinger.com/359b33d4-7682-4e69-a4e4-a94cdb64d8d7/ebd66fe9f7ab64d1009eeb356adf78e6.png" alt="Veep Logo" className="w-48 h-48 mx-auto mb-6" />
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="text-2xl font-semibold text-[#1C1C1C]"
          >
            Carpooling made easy.
          </motion.p>
        </motion.div>
      </div>
    </>
  );
};

export default Splash;