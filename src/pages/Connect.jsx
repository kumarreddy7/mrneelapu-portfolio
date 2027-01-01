import React, { useState } from 'react';
import { Form, Input, notification } from 'antd';
import { motion } from 'framer-motion';
import { Linkedin, Github, Send } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import GlowBorderCard from '../components/GlowBorderCard';
import './Connect.css';

const { TextArea } = Input;

const Connect = () => {
  const [form] = Form.useForm();
  const [notify, notificationHolder] = notification.useNotification();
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
        notify.success({
          title: 'Message sent',
          description: 'Thanks for getting in touch. I will reply by email.',
          placement: 'topRight',
        });
        form.resetFields();
      } else {
        notify.error({
          title: 'Message not sent',
          description: result.message || 'Something went wrong. Please try again later.',
          placement: 'topRight',
        });
      }
    } catch (e) {
      console.error(e);
      notify.error({
        title: 'Network error',
        description: 'Could not connect to the server. Please check your internet connection.',
        placement: 'topRight',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const socialLinks = [
    { name: 'GitHub', icon: <Github size={20} />, url: 'https://github.com/kumarreddy7', color: 'var(--text-primary)' },
    { name: 'LinkedIn', icon: <Linkedin size={20} />, url: 'https://linkedin.com/in/kumarkaneelapu', color: '#0077b5' },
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
        {notificationHolder}

        <motion.div 
          className="connect-header"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="v-title">Get in Touch</h1>
          <p className="v-subtitle">
            Have a project, a role or a question? Send me a message.
          </p>
        </motion.div>

        <div className="connect-grid">
          
          {/* Social Links Section */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
          >
            <GlowBorderCard className="connect-card">
              <h2 className="form-title">Find Me Online</h2>
              <div className="social-grid">
                {socialLinks.map((link, idx) => (
                  <motion.a 
                    key={idx} 
                    href={link.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="social-flip-btn"
                    variants={itemVariants}
                    style={{ '--social-color': link.color, '--on-social': link.name === 'GitHub' ? 'var(--page)' : '#fff' }}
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
            <GlowBorderCard className="connect-card">
              <h2 className="form-title">Send a Message</h2>
              <Form
                form={form}
                layout="vertical"
                onFinish={onFinish}
                className="v-form"
              >
                <Form.Item
                  name="name"
                  label="Name"
                  rules={[{ required: true, message: 'Please input your name!' }]}
                >
                  <Input placeholder="Your name" size="large" className="glass-input" />
                </Form.Item>

                <Form.Item
                  name="email"
                  label="Email"
                  rules={[
                    { required: true, message: 'Please input your email!' },
                    { type: 'email', message: 'Please enter a valid email!' }
                  ]}
                >
                  <Input placeholder="you@example.com" size="large" className="glass-input" />
                </Form.Item>

                <Form.Item
                  name="message"
                  label="Message"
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
                      'Sending...'
                    ) : (
                      <>
                        Send <Send size={18} />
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
