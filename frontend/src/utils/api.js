const API_BASE_URL = 'http://127.0.0.1:8000/api';

export const fetchMonitoredCreators = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/creators`);
    if (!res.ok) throw new Error('Failed to fetch creators');
    return await res.json();
  } catch (error) {
    console.error(error);
    return [];
  }
};

export const fetchTrends = async (channelHandle = null) => {
  try {
    const url = channelHandle 
      ? `${API_BASE_URL}/trends?channel_handle=${encodeURIComponent(channelHandle)}`
      : `${API_BASE_URL}/trends`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch trends');
    return await res.json();
  } catch (error) {
    console.error(error);
    return { videos: [], spikes: [], total_monitored: 0 };
  }
};

export const generateAdConcept = async (videoMetadata, productBrief) => {
  try {
    const res = await fetch(`${API_BASE_URL}/generate-concept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video_id: videoMetadata.video_id,
        title: videoMetadata.title,
        channel_title: videoMetadata.channel_title,
        views: videoMetadata.views,
        spike_factor: videoMetadata.spike_factor,
        product_brief: productBrief,
      }),
    });
    if (!res.ok) {
      const errorData = await res.json();
      const detail = errorData.detail;
      const message = typeof detail === 'string'
        ? detail
        : detail?.message || 'Failed to generate ad concept';
      const error = new Error(message);
      if (detail && typeof detail === 'object') {
        error.code = detail.code;
        error.details = detail;
      }
      error.status = res.status;
      throw error;
    }
    return await res.json();
  } catch (error) {
    console.error(error);
    throw error;
  }
};

export const fetchVideoDetails = async (urlOrId) => {
  try {
    const res = await fetch(`${API_BASE_URL}/video-details?url_or_id=${encodeURIComponent(urlOrId)}`);
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to fetch video details');
    }
    return await res.json();
  } catch (error) {
    console.error(error);
    throw error;
  }
};

export const fetchSwipeFile = async (category = null) => {
  try {
    const url = category 
      ? `${API_BASE_URL}/swipe-file?category=${encodeURIComponent(category)}`
      : `${API_BASE_URL}/swipe-file`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch swipe file');
    return await res.json();
  } catch (error) {
    console.error(error);
    return [];
  }
};

export const saveToSwipeFile = async (hook) => {
  try {
    const res = await fetch(`${API_BASE_URL}/swipe-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(hook),
    });
    if (!res.ok) throw new Error('Failed to save hook to swipe file');
    return await res.json();
  } catch (error) {
    console.error(error);
    return null;
  }
};
