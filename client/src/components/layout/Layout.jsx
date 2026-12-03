import Header from "./Header";
import Footer from "./Footer";

function Layout({ children }) {
  return (
    <div className="site-layout">
      <Header />

      <div className="site-content">{children}</div>

      <Footer />
    </div>
  );
}

export default Layout;
