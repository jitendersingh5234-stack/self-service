import { useState } from "react";
import Configure from "./pages/Configure";
import Review from "./pages/Review";
import RepoSelection from "./pages/RepoSelection";
import Success from "./pages/Success";
import ConfirmPush from "./pages/ConfirmPush";
import ArgoCDTab from "./pages/ArgoCDTab";
import Coralogix from "./pages/Coralogix";
import Secret from "./pages/Secret";
import Layout from "./components/layout/Layout";
import Login from "./pages/Login";
import { AuthProvider, useAuth } from "./contexts/AuthContext";

function AppContent() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'pipeline' | 'argocd' | 'coralogix' | 'secret'>('pipeline');
  const [step, setStep] = useState(1);

  const [selection, setSelection] = useState<{
    pipeline_type: string;
    deploy_target: string;
    version: string;
    create_ecr: boolean;
  } | null>(null);

  const [payload, setPayload] = useState<{
    pipeline_type: string;
    deploy_target: string;
    version: string;
    repo_url: string;
    branch: string;
    create_ecr: boolean;
  } | null>(null);

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <Layout activeTab={activeTab} onTabChange={(tab) => {
      setActiveTab(tab);
      if (tab === 'pipeline') setStep(1); // Reset pipeline to step 1 when switching back
    }}>
      {activeTab === 'pipeline' ? (
        <>
          {/* STEP 1 */}
          {step === 1 && (
            <Configure
              onNext={(data) => {
                setSelection(data);
                setStep(2);
              }}
            />
          )}

          {/* STEP 2 */}
          {step === 2 && selection && (
            <Review
              selection={selection}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          )}

          {/* STEP 3 */}
          {step === 3 && selection && (
            <RepoSelection
              onBack={() => setStep(2)}
              onNext={(repoData) => {
                setPayload({
                  pipeline_type: selection.pipeline_type,
                  deploy_target: selection.deploy_target,
                  version: selection.version,
                  repo_url: repoData.repo_url,
                  branch: repoData.branch,
                  create_ecr: selection.create_ecr,
                });
                setStep(4);
              }}
            />
          )}

          {/* STEP 4 */}
          {step === 4 && payload && (
            <ConfirmPush
              selection={payload}
              onBack={() => setStep(3)}
              onConfirm={() => setStep(5)}
            />
          )}

          {/* STEP 5 */}
          {step === 5 && payload && <Success payload={payload} />}
        </>
      ) : activeTab === 'argocd' ? (
        <ArgoCDTab />
      ) : activeTab === 'coralogix' ? (
        <Coralogix />
      ) : (
        <Secret />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
