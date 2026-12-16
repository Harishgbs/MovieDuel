import { useState, useCallback, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';

export function useVoice(roomCode?: string) {
  const { socket } = useSocket();
  const [isMuted, setIsMuted] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [hasPeer, setHasPeer] = useState(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    if (!socket || !roomCode) return;

    socket.on('voice:peer-joined', async () => {
      setHasPeer(true);
      await startCall();
    });

    socket.on('voice:offer', async (data: { offer: any; from: string }) => {
      if (!localStreamRef.current) await setupLocalStream();
      await handleOffer(data.offer);
    });

    socket.on('voice:answer', async (data: { answer: any }) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
      }
    });

    socket.on('voice:ice-candidate', async (data: { candidate: any }) => {
      if (peerConnectionRef.current && data.candidate) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    });

    socket.on('voice:peer-left', () => {
      setHasPeer(false);
      cleanupPeerConnection();
    });

    return () => {
      socket.off('voice:peer-joined');
      socket.off('voice:offer');
      socket.off('voice:answer');
      socket.off('voice:ice-candidate');
      socket.off('voice:peer-left');
      cleanup();
    };
  }, [socket, roomCode]);

  const setupLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      return stream;
    } catch {
      console.error('Microphone access denied');
      return null;
    }
  };

  const createPeerConnection = (stream: MediaStream) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.onicecandidate = (event) => {
      if (event.candidate && roomCode) {
        socket.emit('voice:ice-candidate', { roomCode, candidate: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      const audioElement = document.createElement('audio');
      audioElement.srcObject = event.streams[0];
      audioElement.autoplay = true;
    };

    pc.onconnectionstatechange = () => {
      setIsConnected(pc.connectionState === 'connected');
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  const startCall = async () => {
    const stream = localStreamRef.current || (await setupLocalStream());
    if (!stream || !roomCode) return;

    const pc = createPeerConnection(stream);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit('voice:offer', { roomCode, offer });
  };

  const handleOffer = async (offer: any) => {
    const stream = localStreamRef.current;
    if (!stream || !roomCode) return;

    const pc = createPeerConnection(stream);
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('voice:answer', { roomCode, answer, targetUserId: '' });
  };

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  }, [isMuted]);

  const joinVoice = useCallback(async () => {
    const stream = await setupLocalStream();
    if (stream && roomCode) {
      setIsConnected(true);
      socket.emit('voice:join', { roomCode });
    }
  }, [roomCode, socket]);

  const leaveVoice = useCallback(() => {
    if (roomCode) socket.emit('voice:leave', { roomCode });
    cleanup();
  }, [roomCode, socket]);

  const cleanupPeerConnection = () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
  };

  const cleanup = () => {
    cleanupPeerConnection();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setIsConnected(false);
    setIsMuted(true);
  };

  return { isMuted, isConnected, hasPeer, toggleMute, joinVoice, leaveVoice };
}
