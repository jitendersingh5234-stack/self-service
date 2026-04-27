import Header from "./Header";
import Footer from "./Footer";
import "./layout.css";

interface LayoutProps {
  children: React.ReactNode;
  activeTab: 'pipeline' | 'argocd' | 'coralogix' | 'secret';
  onTabChange: (tab: 'pipeline' | 'argocd' | 'coralogix' | 'secret') => void;
}

const Layout = ({ children, activeTab, onTabChange }: LayoutProps) => {
  return (
    <div className="app-container">
      <Header activeTab={activeTab} onTabChange={onTabChange} />
      <div className="main-content">
        {children}
      </div>
      <Footer />
    </div>
  );
};

export default Layout;
