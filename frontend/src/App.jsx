import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import TrendReport from './components/TrendReport';
import SwipeFile from './components/SwipeFile';
import AdConceptBriefs from './components/AdConceptBriefs';

export default function App() {
  const [activeTab, setActiveTab] = useState('trends');
  const [selectedVideo, setSelectedVideo] = useState(null);

  const handleSelectVideo = (video) => {
    setSelectedVideo(video);
    setActiveTab('generator');
  };

  const handleClearVideo = () => {
    setSelectedVideo(null);
  };

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="main-content">
        {activeTab === 'trends' && (
          <TrendReport onSelectVideo={handleSelectVideo} />
        )}
        {activeTab === 'swipe' && (
          <SwipeFile />
        )}
        {activeTab === 'generator' && (
          <AdConceptBriefs 
            selectedVideo={selectedVideo} 
            onClearVideo={handleClearVideo} 
            onSelectVideo={handleSelectVideo}
          />
        )}
      </main>
    </div>
  );
}
