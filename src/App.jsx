import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import Home from './pages/Home';
import About from './pages/About';
import Gallery from './pages/Gallery';
import Software from './pages/Software';
import Contact from './pages/Contact';
import { LMSProvider } from './lms/context/LMSContext';
import ToastStack from './lms/components/Toast';
import AuthPage from './lms/pages/AuthPage';
import CoursesCatalog from './lms/pages/CoursesCatalog';
import AdminLayout from './lms/admin/AdminLayout';
import StudentLayout from './lms/student/StudentLayout';
import LiveClassroom from './lms/components/LiveClassroom';
import './lms/styles/lms.css';
import './App.css';

const AppShell = () => {
  const location = useLocation();
  const isLMSPortal =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/student') ||
    location.pathname.startsWith('/auth') ||
    location.pathname.startsWith('/live');

  return (
    <div className="App">
      {!isLMSPortal && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/software" element={<Software />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/courses" element={<CoursesCatalog />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/student/*" element={<StudentLayout />} />
        <Route path="/admin/*" element={<AdminLayout />} />
        <Route path="/live/:roomId" element={<LiveClassroom />} />
      </Routes>
      {!isLMSPortal && <WhatsAppButton />}
      {!isLMSPortal && <Footer />}
      <ToastStack />
    </div>
  );
};

function App() {
  return (
    <LMSProvider>
      <Router>
        <AppShell />
      </Router>
    </LMSProvider>
  );
}

export default App;
