import axios from 'axios';
import { CLARIFAI_API_KEY } from '../config/credentials';

// Returns up to 5 tags for an image URI using Clarifai (if API key present). Otherwise returns [].
export async function getImageTags(uri) {
  if (!CLARIFAI_API_KEY) return [];
  try {
    // Clarifai accepts publicly accessible URLs or base64. For local files, you would need to upload
    // or convert to base64. Here we skip uploading and return []. Integrate upload for production.
    if (uri.startsWith('file:') || uri.startsWith('content:')) return [];

    const body = {
      inputs: [
        {
          data: {
            image: { url: uri },
          },
        },
      ],
    };
    const res = await axios.post(
      'https://api.clarifai.com/v2/models/general-image-recognition/outputs',
      body,
      { headers: { Authorization: `Key ${CLARIFAI_API_KEY}` } }
    );
    const concepts = res?.data?.outputs?.[0]?.data?.concepts ?? [];
    const tags = concepts
      .slice(0, 5)
      .map((c) => c.name)
      .filter(Boolean);
    return tags;
  } catch (e) {
    return [];
  }
}