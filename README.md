# AB Sim Online

## Features
- Live push-to-talk audio between room members using WebRTC
- Four-digit room codes and invite links
- Live room membership and chat
- Profile name/photo (stored in browser local storage)
- Room admin, lock/unlock and kick
- SOS alert to members in the room
- Dark/light theme and local friends list

## Run locally
Requires Node.js 18+.
```bash
npm install
npm start
```
Open http://localhost:3000

## Deploy
This project is ready for a Node hosting service such as Render:
1. Create a new Web Service from this folder/repository.
2. Build command: `npm install`
3. Start command: `npm start`
4. Use the generated HTTPS URL on phones.

The included `render.yaml` can be used as a deployment blueprint. You must create the hosting account and authorize deployment yourself. The app uses in-memory room state: rooms reset when the server restarts and one server instance is recommended. For production use, add persistent storage, TURN relay service, rate limiting, authentication, and stronger moderation controls.

## Important
- Microphone access requires HTTPS (or localhost).
- WebRTC uses a public STUN server. Some mobile networks/firewalls require a TURN server for reliable audio.
- This is a working starter project, not a deployed public website. It does not record audio.
