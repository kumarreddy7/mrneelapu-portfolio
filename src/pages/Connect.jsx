import React, { useState } from 'react';
import { Typography } from 'antd';
const { Title, Paragraph } = Typography;
import { Form, Input, notification } from 'antd';
import { motion } from 'framer-motion';
import { Twitter, Instagram, Linkedin, Github, Mail, MessageCircle, Send } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import './Connect.css';

const { TextArea } = Input;

// Vengeance UI - Glow Border Wrapper Component
const GlowBorderCard = ({ children, className }) => {
  return (
    <div className={`glow-border-card ${className}`}>
      <div className="glow-border-card-inner">
        {children}
      </div>
    </div>
  );
};

const Connect = () => {
  const [form] = Form.useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Web3Forms configuration
  const WEB3FORMS_ACCESS_KEY = "6811a1eb-e595-4c49-9c7f-86d8833d4aa4"; 

  const onFinish = async (values) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          ...values,
        }),
      });

      const result = await response.json();

      if (result.success) {
        notification.success({
          message: 'Transmission Successful!',
          description: 'Thank you for reaching out. Your message has been beamed to my inbox.',
          placement: 'bottomRight',
          className: 'v-notification'
        });
        form.resetFields();
      } else {
        notification.error({
          message: 'Transmission Failed',
          description: result.message || 'Something went wrong. Please try again later.',
          placement: 'bottomRight',
        });
      }
    } catch (e) {
         console.error(e);
         notification.error({
           message: 'Network Error',
           description: 'Could not connect to the server. Please check your internet connection.',
           placement: 'bottomRight',
         });
    } finally {
      setIsSubmitting(false);
    }
  };

  const socialLinks = [
    { name: 'GitHub', icon: <Github size={20} />, url: 'https://github.com/kumarreddy7', color: '#ffffff' },
    { name: 'LinkedIn', icon: <Linkedin size={20} />, url: 'https://linkedin.com/in/kumarkaneelapu', color: '#0077b5' },
    { name: 'Twitter', icon: <Twitter size={20} />, url: 'https://twitter.com/', color: '#1da1f2' },
    { name: 'Instagram', icon: <Instagram size={20} />, url: 'https://instagram.com/', color: '#e1306c' },
    { name: 'Gmail', icon: <Mail size={20} />, url: 'mailto:neelapu@example.com', color: '#ea4335' },
    { name: 'WhatsApp', icon: <MessageCircle size={20} />, url: 'https://wa.me/1234567890', color: '#25d366' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <PageTransition>
      <div className="connect-container">
        
        {/* Vengeance UI - Animated Header */}
        <motion.div 
          className="connect-header"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="v-title">Let's Build Together.</h1>
          <p className="v-subtitle">
            Looking to collaborate, have a question, or just want to say hi? My inbox is always open. Connect with me across the web.
          </p>
        </motion.div>

        <div className="connect-grid">
          
          {/* Social Links Section */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
          >
            <GlowBorderCard>
              <h2 className="form-title">Digital Presence</h2>
              <div className="social-grid">
                {socialLinks.map((link, idx) => (
                  <motion.a 
                    key={idx} 
                    href={link.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="social-flip-btn"
                    variants={itemVariants}
                    style={{ '--social-color': link.color }}
                  >
                    <div className="social-icon-wrapper">
                      {link.icon}
                    </div>
                    <span className="social-name">{link.name}</span>
                  </motion.a>
                ))}
              </div>
            </GlowBorderCard>
          </motion.div>

          {/* Contact Form Section */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <GlowBorderCard>
              <h2 className="form-title">Direct Transmission</h2>
              <Form
                form={form}
                layout="vertical"
                onFinish={onFinish}
                className="v-form"
              >
                <Form.Item
                  name="name"
                  label="Identifier / Name"
                  rules={[{ required: true, message: 'Please input your name!' }]}
                >
                  <Input placeholder="E.g. John Doe" size="large" className="glass-input" />
                </Form.Item>

                <Form.Item
                  name="email"
                  label="Return Address / Email"
                  rules={[
                    { required: true, message: 'Please input your email!' },
                    { type: 'email', message: 'Please enter a valid email!' }
                  ]}
                >
                  <Input placeholder="john@example.com" size="large" className="glass-input" />
                </Form.Item>

                <Form.Item
                  name="message"
                  label="Transmission Data / Message"
                  rules={[{ required: true, message: 'Please input your message!' }]}
                >
                  <TextArea placeholder="Write your message here..." rows={5} className="glass-input" />
                </Form.Item>
                
                <Form.Item name="botcheck" style={{ display: 'none' }}>
                    <Input type="checkbox" />
                </Form.Item>

                <Form.Item style={{ marginBottom: 0 }}>
                  <button 
                    type="submit" 
                    className="animated-v-btn"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      'Transmitting...'
                    ) : (
                      <>
                        Initialize Link <Send size={18} />
                      </>
                    )}
                  </button>
                </Form.Item>
              </Form>
            </GlowBorderCard>
          </motion.div>

        </div>
      </div>
    </PageTransition>
  );
};

export default Connect;
