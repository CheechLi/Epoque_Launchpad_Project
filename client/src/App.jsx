import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

import Layout from "./components/layout/Layout";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import WatchDetail from "./pages/WatchDetail";
import Recommend from "./pages/Recommend";
import "./App.css";

function AppRoutes() {
  const location = useLocation();

  return (
    <>
      <div hidden={location.pathname !== "/explore"}>
        <Explore />
      </div>

      <div hidden={location.pathname !== "/recommend"}>
        <Recommend />
      </div>

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/explore" element={null} />

        <Route path="/recommend" element={null} />

        <Route path="/watches/:id" element={<WatchDetail />} />

        <Route
          path="*"
          element={
            <main className="container">
              <h1>Page Not Found</h1>
              <p>The page you are looking for could not be found.</p>
              <Link to="/explore">Back to Home</Link>
            </main>
          }
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <AppRoutes />
      </Layout>
    </BrowserRouter>
  );
}

export default App;
