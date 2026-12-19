import React, { useEffect, useRef, useState } from 'react';
import { Globe, Loader2, Shield, Users, X } from 'lucide-react';
import { ClubBadge } from '../game/clubBadges';
import {
  computeClubRating,
  getOnlineRankInfo,
  getPlayerStars,
  getUserOvr,
} from '../game/careerStore';
import { CareerState } from '../game/careerTypes';
import { uiAudio } from '../game/uiAudio';

export interface OnlineMatchFoundPayload {
  roomId: string;
  side: 'home' | 'away';
  opponentName: string;
  opponentClubId: string;
  opponentClubName: string;
  opponentOvr: number;
  opponentStars: number;
  opponentRankLabel: string;
}

interface OnlineLobbyScreenProps {
  career: CareerState;
  onCancel: () => void;
  onMatchReady: (payload: OnlineMatchFoundPayload) => void;
}

type LobbyPhase = 'connecting' | 'searching' | 'match_found' | 'error';

export const OnlineLobbyScreen: React.FC<OnlineLobbyScreenProps> = ({
  career,
  onCancel,
  onMatchReady,
}) => {
  const [phase, setPhase] = useState<LobbyPhase>('connecting');
  const [onlineCount, setOnlineCount] = useState(1);
  const [queuedCount, setQueuedCount] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [countdown, setCountdown] = useState(5);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [foundMatch, setFoundMatch] = useState<OnlineMatchFoundPayload | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const readyFiredRef = useRef(false);

  const myClub = career.clubs.find((c) => c.id === career.currentClubId) ?? career.clubs[0];
  const myOvr = getUserOvr(career);
  const myClubOvr = computeClubRating(career, myClub.id);
  const myStars = getPlayerStars(myOvr);
  const myRank = getOnlineRankInfo(career.onlinePoints ?? 0);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setPhase('searching');
      ws.send(
        JSON.stringify({
          type: 'join_queue',
          profile: {
            name: career.player.name || 'نجم مصر',
            clubId: myClub.id,
            clubName: myClub.nameAr,
            ovr: myOvr,
            stars: myStars,
            rankLabel: myRank.labelAr,
            onlinePoints: career.onlinePoints ?? 0,
          },
        })
      );
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data));
        if (typeof msg.onlineCount === 'number') setOnlineCount(msg.onlineCount);
        if (typeof msg.queuedCount === 'number') setQueuedCount(msg.queuedCount);

        if (msg.type === 'match_found' && msg.opponent) {
          const payload: OnlineMatchFoundPayload = {
            roomId: msg.roomId,
            side: msg.side === 'away' ? 'away' : 'home',
            opponentName: msg.opponent.name,
            opponentClubId: msg.opponent.clubId,
            opponentClubName: msg.opponent.clubName,
            opponentOvr: msg.opponent.ovr,
            opponentStars: msg.opponent.stars,
            opponentRankLabel: msg.opponent.rankLabel,
          };
          setFoundMatch(payload);
          setCountdown(msg.countdownSeconds ?? 5);
          setPhase('match_found');
        }
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onerror = () => {
      setErrorMsg('تعذر الاتصال بخادم الأونلاين الآن — تأكد من اتصال الإنترنت وحاول مرة أخرى.');
      setPhase('error');
    };

    ws.onclose = () => {
      if (!readyFiredRef.current && phase !== 'match_found') {
        setPhase((prev) => (prev === 'match_found' ? prev : 'error'));
      }
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN && !readyFiredRef.current) {
        ws.send(JSON.stringify({ type: 'cancel_queue' }));
      }
      ws.close();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'searching') return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'match_found' || !foundMatch) return;
    if (countdown <= 0) {
      if (!readyFiredRef.current) {
        readyFiredRef.current = true;
        onMatchReady(foundMatch);
      }
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [phase, countdown, foundMatch, onMatchReady]);

  const handleCancel = () => {
    uiAudio.playClick();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'cancel_queue' }));
    }
    onCancel();
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950/85 to-slate-950 p-4 text-white"
    >
      {/* Top Bar */}
      <div className="mb-4 flex w-full max-w-2xl items-center justify-between rounded-2xl border border-sky-400/35 bg-neutral-950/85 px-4 py-2.5 shadow-xl">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-sky-400" />
          <span className="font-display text-sm font-black sm:text-base">
            مباراة أونلاين حقيقية (1v1)
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs font-black">
          <span className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-emerald-300">
            <Users className="h-3.5 w-3.5" />
            متصلون الآن: {onlineCount}
          </span>
          <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-sky-300">
            {myRank.badge} {myRank.labelAr} ({career.onlinePoints ?? 0}pt)
          </span>
        </div>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-2xl rounded-3xl border-2 border-sky-400/45 bg-neutral-950/92 p-6 text-center shadow-[0_0_50px_rgba(14,165,233,0.28)]">
        {phase === 'connecting' && (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="h-10 w-10 animate-spin text-sky-400" />
            <div className="text-base font-black text-white">جارٍ الاتصال بخادم المباريات الحقيقي...</div>
          </div>
        )}

        {phase === 'searching' && (
          <div className="flex flex-col items-center gap-4">
            {/* Spinning Player Card */}
            <div className="relative flex h-36 w-28 flex-col items-center justify-center rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-500/25 via-neutral-900 to-neutral-950 p-3 shadow-[0_0_30px_rgba(251,191,36,0.35)]">
              <div className="mb-1 animate-pulse">
                <ClubBadge clubId={myClub.id} clubName={myClub.nameAr} size={46} />
              </div>
              <div className="font-mono-num text-xl font-black text-amber-300">{myOvr}</div>
              <div className="max-w-full truncate text-[10px] font-black text-white">
                {career.player.name || 'نجم مصر'}
              </div>
              <div className="text-[9px] text-amber-300">
                {'⭐'.repeat(myStars)}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2 text-lg font-black text-sky-300">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>جارٍ البحث عن خصم حقيقي...</span>
              </div>
              <div className="font-mono-num text-xs font-bold text-neutral-300">
                الوقت المنقضي: {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                {String(elapsedSec % 60).padStart(2, '0')} · لاعبون في الانتظار: {queuedCount}
              </div>
              <div className="text-[11px] font-bold text-neutral-400">
                افتح اللعبة من متصفح أو جهاز آخر واضغط «العب أونلاين» ليتصل اللاعبان فوراً في نفس المباراة!
              </div>
            </div>

            <button
              type="button"
              onClick={handleCancel}
              className="mt-2 flex min-h-[44px] items-center gap-2 rounded-xl border border-red-500/50 bg-red-600/20 px-6 text-sm font-black text-red-200 hover:bg-red-600/35"
            >
              <X className="h-4 w-4" />
              <span>إلغاء البحث</span>
            </button>
          </div>
        )}

        {phase === 'match_found' && foundMatch && (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-xl bg-emerald-500/20 px-4 py-1 text-sm font-black text-emerald-300">
              ✅ تم العثور على خصم حقيقي!
            </div>

            <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-white/15 bg-black/45 p-4">
              {/* You */}
              <div className="flex flex-col items-center gap-1.5">
                <ClubBadge clubId={myClub.id} clubName={myClub.nameAr} size={58} />
                <div className="font-display text-sm font-black text-white">
                  {career.player.name || 'نجم مصر'}
                </div>
                <div className="text-[11px] font-bold text-amber-300">
                  {myClub.nameAr} · تقييم {myClubOvr}
                </div>
                <div className="text-[10px] text-sky-300">{myRank.badge} {myRank.labelAr}</div>
              </div>

              <div className="flex flex-col items-center gap-1">
                <span className="font-display text-2xl font-black text-amber-400">VS</span>
                <span className="font-mono-num flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500/20 text-2xl font-black text-emerald-300">
                  {countdown}
                </span>
              </div>

              {/* Opponent */}
              <div className="flex flex-col items-center gap-1.5">
                <ClubBadge
                  clubId={foundMatch.opponentClubId}
                  clubName={foundMatch.opponentClubName}
                  size={58}
                />
                <div className="font-display text-sm font-black text-white">
                  {foundMatch.opponentName}
                </div>
                <div className="text-[11px] font-bold text-amber-300">
                  {foundMatch.opponentClubName} · OVR {foundMatch.opponentOvr}
                </div>
                <div className="text-[10px] text-sky-300">
                  {foundMatch.opponentRankLabel} · {'⭐'.repeat(foundMatch.opponentStars)}
                </div>
              </div>
            </div>

            <div className="text-xs font-bold text-emerald-300">
              المباراة تبدأ تلقائياً خلال {countdown} ثوانٍ... (+30 نقطة للفوز / -20 للخسارة)
            </div>
          </div>
        )}

        {phase === 'error' && (
          <div className="flex flex-col items-center gap-3 py-6">
            <Shield className="h-10 w-10 text-red-400" />
            <div className="text-sm font-black text-red-300">
              {errorMsg ?? 'انقطع الاتصال بخادم الأونلاين.'}
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="mt-2 min-h-[42px] rounded-xl bg-neutral-800 px-6 text-xs font-black text-white hover:bg-neutral-700"
            >
              العودة للقائمة الرئيسية
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
