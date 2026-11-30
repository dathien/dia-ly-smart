import React, { useEffect, useState } from 'react';
import { ensureDatabaseSeeded } from './core/db';
import { GradeLevel, MainRoute, NavIntent } from './core/types';
import { useSimulationStore } from './core/SimulationState';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './modules/HomePage';
import { CurriculumHub } from './modules/CurriculumHub';
import { SimulationHub } from './modules/SimulationHub';
import { AtlasGISView } from './modules/AtlasGISView';
import { TerrainPracticeView } from './modules/TerrainPracticeView';
import { ChartBuilderView } from './modules/ChartBuilderView';
import { GeoCalculatorView } from './modules/GeoCalculatorView';
import { MathLiveEditorView } from './modules/MathLiveEditor';
import { GamesHub } from './modules/GamesHub';
import { PracticeReviewHub } from './modules/PracticeReviewHub';
import { ExamStudioHub } from './modules/ExamStudioHub';
import { TeacherCornerHub } from './modules/TeacherCornerHub';
import { PresentationMode } from './modules/PresentationMode';
import { UserGuideView } from './modules/UserGuideView';

export default function App() {
  const [route, setRoute] = useState<MainRoute>('home');
  const [prevRoute, setPrevRoute] = useState<MainRoute>('home');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(12);
  const [navIntent, setNavIntent] = useState<NavIntent>({});
  const [dbReady, setDbReady] = useState(false);

  const reducedMotion = useSimulationStore((s) => s.reducedMotion);
  const setParam = useSimulationStore((s) => s.setParam);
  const setActiveSim = useSimulationStore((s) => s.setActiveSim);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (media?.matches) {
      setParam('reducedMotion', true);
    }
    ensureDatabaseSeeded().finally(() => setDbReady(true));
  }, [setParam]);

  const handleNavigate = (nextRoute: MainRoute, intentOrGrade?: NavIntent | GradeLevel) => {
    const intent: NavIntent =
      typeof intentOrGrade === 'number'
        ? { grade: intentOrGrade, nonce: Date.now() }
        : intentOrGrade ?? { nonce: Date.now() };

    if (intent.grade) setSelectedGrade(intent.grade);
    if (intent.simId) {
      setActiveSim(intent.simId, intent.simMode);
    } else if (intent.simMode) {
      setParam('viewMode', intent.simMode);
    }

    if (nextRoute === 'presentation' && route !== 'presentation') {
      setPrevRoute(route);
    }
    setNavIntent(intent);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  if (route === 'presentation') {
    return (
      <ErrorBoundary onReset={() => setRoute('home')}>
        <PresentationMode onExit={() => setRoute(prevRoute === 'presentation' ? 'simulations' : prevRoute)} />
      </ErrorBoundary>
    );
  }

  return (
    <div className="flex min-h-screen w-full min-w-0 flex-col bg-[#F5F8FC] text-[#172B4D]">
      <Header currentRoute={route} onNavigate={handleNavigate} />

      <main className="min-w-0 w-full flex-1">
        {!dbReady ? (
          <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3954]" />
            <p className="mt-4 text-[16px] font-semibold text-[#172B4D]">
              Đang khởi tạo học liệu Địa lí THPT 10 · 11 · 12 và 13 hồ sơ đề mẫu 2026–2027...
            </p>
          </div>
        ) : (
          <ErrorBoundary onReset={() => setRoute('home')}>
            {route === 'home' && <HomePage reducedMotion={reducedMotion} onNavigate={handleNavigate} />}
            {route === 'curriculum' && (
              <CurriculumHub
                key={`curr-${selectedGrade}-${navIntent.nonce ?? 0}`}
                initialGrade={selectedGrade}
                onNavigate={handleNavigate}
              />
            )}
            {route === 'simulations' && (
              <SimulationHub
                navIntent={navIntent}
                onOpenPresentation={() => handleNavigate('presentation')}
              />
            )}
            {route === 'atlas' && <AtlasGISView navIntent={navIntent} />}
            {route === 'terrain' && <TerrainPracticeView />}
            {route === 'charts' && <ChartBuilderView />}
            {route === 'calculator' && <GeoCalculatorView />}
            {route === 'mathlive' && <MathLiveEditorView />}
            {route === 'games' && <GamesHub />}
            {route === 'practice' && <PracticeReviewHub navIntent={navIntent} />}
            {route === 'exam-studio' && <ExamStudioHub navIntent={navIntent} />}
            {route === 'teacher' && <TeacherCornerHub navIntent={navIntent} onNavigate={handleNavigate} />}
            {route === 'guide' && <UserGuideView />}
          </ErrorBoundary>
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
