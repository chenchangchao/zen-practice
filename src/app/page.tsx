"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Clock3,
  Gauge,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Square,
  Volume2,
  Waves,
} from "lucide-react";
import SmokeCanvas from "@/components/SmokeCanvas";

type TrackCategory = "全部" | "晨间" | "深睡" | "颂钵" | "竹笛" | "疗愈" | "沉思";

type Track = {
  id: string;
  title: string;
  artist: string;
  file: string;
  category: Exclude<TrackCategory, "全部">;
  length: string;
  scene: "stone" | "hall";
};

const tracks: Track[] = [
  {
    id: "528hz-morning",
    title: "528Hz 舒缓深沉早晨冥想",
    artist: "正念瑜伽音乐",
    file: "morning-528hz-meditation.mp3",
    category: "晨间",
    length: "晨间舒展",
    scene: "hall",
  },
  {
    id: "singing-bowl",
    title: "干净无广告纯西藏钵音",
    artist: "疗愈 · 静心 · 纾压",
    file: "tibetan-singing-bowl-pure.mp3",
    category: "颂钵",
    length: "深度静坐",
    scene: "stone",
  },
  {
    id: "bamboo-flute",
    title: "竹笛声声水波氤氲",
    artist: "竹笛冥想",
    file: "bamboo-flute-water-meditation.mp3",
    category: "竹笛",
    length: "短时放松",
    scene: "stone",
  },
  {
    id: "body-relax",
    title: "身体放松冥想",
    artist: "金色疗愈光芒引导",
    file: "guided-body-relaxation-golden-light.mp3",
    category: "疗愈",
    length: "引导冥想",
    scene: "hall",
  },
  {
    id: "sleep-violin",
    title: "安详的小提琴音乐",
    artist: "集中精力进入睡眠",
    file: "peaceful-violin-sleep-focus.mp3",
    category: "深睡",
    length: "睡前安顿",
    scene: "stone",
  },
  {
    id: "himalaya-flute",
    title: "沉下心来听喜马拉雅长笛",
    artist: "长笛 · 静心旋律",
    file: "himalayan-flute-stillness.mp3",
    category: "竹笛",
    length: "轻量练习",
    scene: "hall",
  },
  {
    id: "stress-release",
    title: "缓解压力音乐",
    artist: "冥想音乐",
    file: "stress-relief-meditation.mp3",
    category: "疗愈",
    length: "午间恢复",
    scene: "stone",
  },
  {
    id: "ancient-persian",
    title: "古代波斯内心和平",
    artist: "放松音乐 · 沉思音乐",
    file: "ancient-persian-inner-peace.mp3",
    category: "沉思",
    length: "安静沉思",
    scene: "stone",
  },
];

const categories: TrackCategory[] = ["全部", "晨间", "深睡", "颂钵", "竹笛", "疗愈", "沉思"];
const sessionDurations = [
  { label: "不限", value: 0 },
  { label: "5 分钟", value: 5 * 60 },
  { label: "15 分钟", value: 15 * 60 },
  { label: "30 分钟", value: 30 * 60 },
  { label: "60 分钟", value: 60 * 60 },
];
const playbackRates = [0.75, 1, 1.25, 1.5, 2];
const scenes = {
  stone: {
    image: "/static/images/img1.png",
    label: "石墙香烟",
  },
  hall: {
    image: "/static/images/img2.png",
    label: "木殿晨光",
  },
};

const subscribeToHydration = () => () => {};

function useHydrated() {
  return useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
}

function audioPath(file: string) {
  return `/static/audio/${encodeURIComponent(file)}`;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${remainingSeconds}`;
  }

  return `${minutes}:${remainingSeconds}`;
}

export default function ZenHome() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [selectedTrackId, setSelectedTrackId] = useState(tracks[0].id);
  const [category, setCategory] = useState<TrackCategory>("全部");
  const [query, setQuery] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.72);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sessionLimit, setSessionLimit] = useState(15 * 60);
  const [elapsedSession, setElapsedSession] = useState(0);
  const [sceneKey, setSceneKey] = useState<keyof typeof scenes>("hall");
  const hasMounted = useHydrated();

  const selectedTrack = tracks.find((track) => track.id === selectedTrackId) ?? tracks[0];
  const activeScene = scenes[sceneKey];

  const filteredTracks = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    return tracks.filter((track) => {
      const matchesCategory = category === "全部" || track.category === category;
      const matchesKeyword =
        keyword.length === 0 ||
        `${track.title} ${track.artist} ${track.category}`.toLowerCase().includes(keyword);

      return matchesCategory && matchesKeyword;
    });
  }, [category, query]);

  const remainingSession =
    sessionLimit > 0 ? Math.max(sessionLimit - elapsedSession, 0) : undefined;
  const progressMax = duration || 0;

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      await audio.play();
      setIsPlaying(true);
      return;
    }

    audio.pause();
    setIsPlaying(false);
  };

  const stopPlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
    setCurrentTime(0);
    setElapsedSession(0);
  };

  const replay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    setCurrentTime(0);
    setElapsedSession(0);
    await audio.play();
    setIsPlaying(true);
  };

  const selectTrack = (track: Track) => {
    const audio = audioRef.current;
    const shouldResume = Boolean(audio && !audio.paused);

    setSelectedTrackId(track.id);
    setSceneKey(track.scene);
    setCurrentTime(0);
    setDuration(0);
    setElapsedSession(0);

    window.setTimeout(async () => {
      const nextAudio = audioRef.current;
      if (!nextAudio) return;
      nextAudio.volume = volume;
      nextAudio.playbackRate = playbackRate;

      if (shouldResume) {
        await nextAudio.play();
        setIsPlaying(true);
      }
    }, 0);
  };

  const seek = (value: string) => {
    const audio = audioRef.current;
    if (!audio) return;

    const nextTime = Number(value);
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const changeVolume = (value: string) => {
    const nextVolume = Number(value);
    setVolume(nextVolume);
    if (audioRef.current) audioRef.current.volume = nextVolume;
  };

  const changePlaybackRate = (value: string) => {
    const nextRate = Number(value);
    setPlaybackRate(nextRate);
    if (audioRef.current) audioRef.current.playbackRate = nextRate;
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const syncTime = () => setCurrentTime(audio.currentTime);
    const syncDuration = () => setDuration(audio.duration || 0);
    const handleEnded = () => {
      setIsPlaying(false);
      setElapsedSession(0);
    };

    audio.volume = volume;
    audio.playbackRate = playbackRate;
    audio.addEventListener("timeupdate", syncTime);
    audio.addEventListener("loadedmetadata", syncDuration);
    audio.addEventListener("durationchange", syncDuration);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", syncTime);
      audio.removeEventListener("loadedmetadata", syncDuration);
      audio.removeEventListener("durationchange", syncDuration);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [hasMounted, playbackRate, selectedTrackId, volume]);

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      setElapsedSession((seconds) => seconds + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    if (sessionLimit === 0 || elapsedSession < sessionLimit) return;
    stopPlayback();
  }, [elapsedSession, sessionLimit]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070706] text-stone-50">
      <Image
        src={activeScene.image}
        alt={activeScene.label}
        fill
        priority
        sizes="100vw"
        className="absolute inset-0 object-cover opacity-72 transition-opacity duration-700"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_18%,rgba(181,154,103,0.20),transparent_30%),linear-gradient(90deg,rgba(4,7,10,0.88)_0%,rgba(10,13,17,0.56)_44%,rgba(5,5,5,0.86)_100%)]" />
      <SmokeCanvas />

      {hasMounted ? (
        <audio ref={audioRef} src={audioPath(selectedTrack.file)} preload="metadata" />
      ) : null}

      <section className="relative z-20 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-7 lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.38em] text-amber-100/60">
              mindful sound room
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[0.12em] text-stone-50 sm:text-4xl">
              清净心 · 正念冥想
            </h1>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-black/28 px-3 py-2 text-sm text-stone-200 backdrop-blur-md sm:flex">
            <Waves className="h-4 w-4 text-amber-200" />
            <span>{activeScene.label}</span>
          </div>
        </header>

        <div className="grid flex-1 items-end gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_430px] lg:py-10">
          <section className="max-w-3xl self-center pt-20 sm:pt-28 lg:pt-0">
            <p className="mb-5 inline-flex items-center gap-2 border-l border-amber-200/60 bg-black/20 px-4 py-2 text-sm text-amber-100/80 backdrop-blur-sm">
              <Moon className="h-4 w-4" />
              选择一段声音，给当下留出一口完整的呼吸
            </p>
            <h2 className="text-5xl font-semibold leading-tight tracking-normal text-white sm:text-7xl lg:text-8xl">
              Inner Peace
              <span className="block text-2xl font-light tracking-[0.32em] text-amber-100/75 sm:text-4xl">
                静心练习
              </span>
            </h2>
            <p className="mt-6 max-w-xl text-base leading-8 text-stone-200/78 sm:text-lg">
              烟雾随画布缓慢升起，音乐可以按场景筛选，设置本次播放时长后随时暂停、中断或重播。
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              {(Object.keys(scenes) as Array<keyof typeof scenes>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSceneKey(key)}
                  className={`h-11 border px-4 text-sm font-medium transition-colors ${
                    sceneKey === key
                      ? "border-amber-200/75 bg-amber-100 text-stone-950"
                      : "border-white/15 bg-black/24 text-stone-100 backdrop-blur-md hover:bg-white/10"
                  }`}
                >
                  {scenes[key].label}
                </button>
              ))}
            </div>
          </section>

          <aside className="border border-white/14 bg-[#080806]/68 p-4 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.28em] text-amber-100/55">Now Playing</p>
                <h3 className="mt-2 truncate text-2xl font-semibold tracking-normal text-stone-50">
                  {selectedTrack.title}
                </h3>
                <p className="mt-1 text-sm text-stone-300/75">
                  {selectedTrack.artist} · {selectedTrack.category}
                </p>
              </div>
              <button
                type="button"
                onClick={replay}
                aria-label="重播当前音乐"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/15 bg-white/8 text-stone-100 transition-colors hover:bg-white/14"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6">
              <input
                type="range"
                min="0"
                max={progressMax}
                step="0.1"
                value={Math.min(currentTime, progressMax)}
                onChange={(event) => seek(event.target.value)}
                className="zen-range w-full"
                aria-label="播放进度"
              />
              <div className="mt-2 flex justify-between text-xs tabular-nums text-stone-300/72">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-[72px_1fr_72px] items-center gap-3">
              <button
                type="button"
                onClick={stopPlayback}
                aria-label="中断并回到开头"
                className="flex h-13 items-center justify-center border border-white/15 bg-white/8 text-stone-100 transition-colors hover:bg-white/14"
              >
                <Square className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-14 items-center justify-center gap-3 bg-amber-100 text-base font-semibold text-stone-950 transition-opacity hover:opacity-90"
                aria-label={isPlaying ? "暂停音乐" : "播放音乐"}
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                {isPlaying ? "暂停" : "播放"}
              </button>
              <button
                type="button"
                onClick={replay}
                aria-label="从头重播"
                className="flex h-13 items-center justify-center border border-white/15 bg-white/8 text-stone-100 transition-colors hover:bg-white/14"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <label className="block border border-white/12 bg-white/7 p-3">
                <span className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-stone-300/75">
                  <Clock3 className="h-4 w-4 text-amber-200" />
                  播放时长
                </span>
                <select
                  value={sessionLimit}
                  onChange={(event) => {
                    setSessionLimit(Number(event.target.value));
                    setElapsedSession(0);
                  }}
                  className="h-10 w-full bg-transparent text-sm text-stone-50 outline-none"
                  aria-label="本次播放时长"
                >
                  {sessionDurations.map((item) => (
                    <option key={item.label} value={item.value} className="bg-stone-950">
                      {item.label}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs tabular-nums text-stone-300/70">
                  {remainingSession === undefined ? "持续播放" : `剩余 ${formatTime(remainingSession)}`}
                </p>
              </label>

              <label className="block border border-white/12 bg-white/7 p-3">
                <span className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-stone-300/75">
                  <Gauge className="h-4 w-4 text-amber-200" />
                  倍速
                </span>
                <select
                  value={playbackRate}
                  onChange={(event) => changePlaybackRate(event.target.value)}
                  className="h-10 w-full bg-transparent text-sm text-stone-50 outline-none"
                  aria-label="播放速度"
                >
                  {playbackRates.map((rate) => (
                    <option key={rate} value={rate} className="bg-stone-950">
                      {rate}x
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="mt-4 flex items-center gap-3 border border-white/12 bg-white/7 px-3 py-3">
              <Volume2 className="h-4 w-4 shrink-0 text-amber-200" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(event) => changeVolume(event.target.value)}
                className="zen-range w-full"
                aria-label="音量"
              />
              <span className="w-10 text-right text-xs tabular-nums text-stone-300/72">
                {Math.round(volume * 100)}
              </span>
            </label>
          </aside>
        </div>

        <section className="relative z-20 border-t border-white/12 py-5">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`h-10 shrink-0 border px-4 text-sm transition-colors ${
                    category === item
                      ? "border-amber-200/80 bg-amber-100 text-stone-950"
                      : "border-white/14 bg-black/28 text-stone-200 hover:bg-white/10"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <label className="flex h-10 items-center gap-2 border border-white/14 bg-black/30 px-3 text-sm text-stone-200 backdrop-blur-md lg:w-72">
              <Search className="h-4 w-4 text-stone-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索音乐、乐器或场景"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-stone-400"
                aria-label="搜索音乐"
              />
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {filteredTracks.map((track) => {
              const isSelected = track.id === selectedTrack.id;

              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => selectTrack(track)}
                  className={`min-h-28 border p-4 text-left transition-colors ${
                    isSelected
                      ? "border-amber-200/75 bg-amber-100 text-stone-950"
                      : "border-white/12 bg-black/34 text-stone-100 hover:bg-white/10"
                  }`}
                >
                  <span className="text-xs font-medium uppercase tracking-[0.22em] opacity-70">
                    {track.category}
                  </span>
                  <span className="mt-3 block text-base font-semibold leading-6 tracking-normal">
                    {track.title}
                  </span>
                  <span className="mt-2 block text-sm opacity-70">
                    {track.artist} · {track.length}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </section>
    </main>
  );
}
