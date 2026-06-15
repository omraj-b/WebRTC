const socket = io();
let dataChannel;

let pc = new RTCPeerConnection({
  // iceServers: [{ urls: "stun:stun.l.google.com:19302" }] // STUN server
//   iceServers: [] // No STUN server for Exp-2
  iceServers: [
  {
    urls: "stun:stun.l.google.com:19302" // STUN server
  },
  {
    urls: ["turn:openrelay.metered.ca:80?transport=tcp",
    "turn:openrelay.metered.ca:443?transport=tcp"], // TURN server
    username: "openrelayproject",
    credential: "openrelayproject"
  }
  ],
  // iceTransportPolicy: "relay" // Force TURN usage for Exp-5
});

pc.onicecandidateerror = (e) => {
  console.log("ICE Candidate Error:", e);
};

// let dataChannel = pc.createDataChannel("chat");

// dataChannel.onmessage = (event) => {
//   document.getElementById("messages").innerHTML += `<p>${event.data}</p>`;
// };

// Receive channel (for second peer)
pc.ondatachannel = (event) => {
  dataChannel = event.channel;

  dataChannel.onopen = () => console.log("DataChannel OPEN (receiver)");

  dataChannel.onmessage = (event) => {
    document.getElementById("messages").innerHTML += `<p>${event.data}</p>`;
  };
};
// pc.ondatachannel = (event) => {
//   event.channel.onmessage = (e) => {
//     document.getElementById("messages").innerHTML += `<p>${e.data}</p>`;
//   };
// };

// ICE candidates
pc.onicecandidate = (event) => {
  if (event.candidate) {
    const parsed = parseCandidate(event.candidate.candidate);
    console.log("Parsed Candidate:", parsed);

    socket.emit("signal", { candidate: event.candidate });
  }
};
// pc.onicecandidate = (event) => {
//   if (event.candidate) {
//     socket.emit("signal", { candidate: event.candidate });
//   }
// };

// Receive signaling data
socket.on("signal", async (data) => {
  if (data.sdp) {
    await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));

    if (data.sdp.type === "offer") {
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit("signal", { sdp: pc.localDescription });
    }
  }

  if (data.candidate) {
    await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
  }
});

// Create offer (Peer A)
async function start(isInitiator) {
  if (isInitiator) {
    createDataChannel();

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socket.emit("signal", { sdp: pc.localDescription });
  }
}

// start();

function createDataChannel() {
  dataChannel = pc.createDataChannel("chat");

  dataChannel.onopen = () => console.log("DataChannel OPEN (initiator)");

  dataChannel.onmessage = (event) => {
    document.getElementById("messages").innerHTML += `<p>${event.data}</p>`;
  };
}

// Send message
function sendMessage() {
  const msg = document.getElementById("msg").value;

  if (dataChannel && dataChannel.readyState === "open") {
    dataChannel.send(msg);
  } else {
    console.log("DataChannel not open yet");
  }
}
// function sendMessage() {
//   const msg = document.getElementById("msg").value;
//   dataChannel.send(msg);
// }


function parseCandidate(candidate) {
  const parts = candidate.split(" ");
  return {
    foundation: parts[0],
    component: parts[1],
    protocol: parts[2],
    priority: parts[3],
    ip: parts[4],
    port: parts[5],
    type: parts[7]
  };
}