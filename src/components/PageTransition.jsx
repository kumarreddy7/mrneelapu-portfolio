import React from 'react';
import { motion } from 'framer-motion';

// Reveals as soon as any part is on screen. A minimum share would leave tall sections
// blank on short screens, where that share can never be visible at once.
const PageTransition = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};

export default PageTransition;
