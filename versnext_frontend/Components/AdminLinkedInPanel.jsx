"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  KeyRound,
  Linkedin,
  Play,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

const TIMEZONES = [
  "Asia/Karachi",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Dubai",
  "Asia/Singapore",
];

function StatusBadge({ status }) {
  const styles = {
    published: "bg-emerald-50 text-emerald-700 border-emerald-200",
    scheduled: "bg-amber-50 text-amber-700 border-amber-200",
    draft: "bg-slate-100 text-slate-700 border-slate-200",
    failed: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[status] || styles.draft}`}>
      {status}
    </span>
  );
}

export default function AdminLinkedInPanel({ apiBase, headers, onNotify, onError }) {
  const [loading, setLoading] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [localError, setLocalError] = useState("");
  const [localSuccess, setLocalSuccess] = useState("");

  const showError = (msg) => {
    setLocalError(msg || "");
    if (msg) setLocalSuccess("");
    onError?.(msg || "");
  };

  const showSuccess = (msg) => {
    setLocalSuccess(msg || "");
    if (msg) setLocalError("");
    onNotify?.(msg || "");
  };

  const [settings, setSettings] = useState({
    has_token: false,
    masked_token: "",
    person_urn: "",
    profile_name: "",
    profile_email: "",
    auto_post_enabled: false,
    daily_post_time: "09:00",
    timezone: "Asia/Karachi",
    tone: "Professional, insightful, and practical",
    default_topics: "",
    last_auto_posted_date: null,
    cron_secret: "",
  });

  const [accessTokenInput, setAccessTokenInput] = useState("");
  const [posts, setPosts] = useState([]);

  const [topic, setTopic] = useState("");
  const [content, setContent] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [isAiGenerated, setIsAiGenerated] = useState(false);
  const [mediaFiles, setMediaFiles] = useState([]); // [{ file, url, isVideo }]

  const handleMediaChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;

    const hasVideoInPicked = picked.some((f) => f.type.startsWith("video/"));
    if (hasVideoInPicked) {
      if (picked.length > 1 || mediaFiles.some((m) => !m.isVideo)) {
        showError("LinkedIn allows either 1 video OR up to 9 images per post (not mixed).");
        return;
      }
      const video = picked[0];
      setMediaFiles([{ file: video, url: URL.createObjectURL(video), isVideo: true }]);
      return;
    }

    if (mediaFiles.some((m) => m.isVideo)) {
      showError("Remove the attached video first before adding images.");
      return;
    }

    const combined = [
      ...mediaFiles,
      ...picked.map((file) => ({ file, url: URL.createObjectURL(file), isVideo: false })),
    ].slice(0, 9);

    if (mediaFiles.length + picked.length > 9) {
      showError("Maximum 9 images allowed per LinkedIn post.");
    }
    setMediaFiles(combined);
  };

  const removeMediaAt = (index) => {
    setMediaFiles((prev) => {
      const target = prev[index];
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const clearMedia = () => {
    mediaFiles.forEach((m) => m.url && URL.revokeObjectURL(m.url));
    setMediaFiles([]);
  };

  const loadLinkedInData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/admin/linkedin`, { headers });
      const payload = await res.json();
      if (!res.ok || !payload.status) {
        throw new Error(payload.message || "Failed to load LinkedIn automation data.");
      }
      setSettings(payload.data.settings);
      setPosts(payload.data.posts || []);
    } catch (err) {
      onError?.(err.message || "Could not load LinkedIn data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("linkedin") === "connected") {
      showSuccess("LinkedIn connected via OAuth! Your access token & Person URN are saved.");
      window.history.replaceState({}, "", window.location.pathname);
    } else if (params.get("linkedin_error")) {
      showError(params.get("linkedin_error"));
      window.history.replaceState({}, "", window.location.pathname);
    }
    loadLinkedInData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConnectOAuth = async () => {
    onError?.("");
    try {
      const res = await fetch(`${apiBase}/admin/linkedin/oauth-url`, { headers });
      const payload = await res.json();
      if (!res.ok || !payload.status || !payload.data?.url) {
        throw new Error(payload.message || "Could not start LinkedIn OAuth.");
      }
      window.location.href = payload.data.url;
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    showError("");
    showSuccess("");

    try {
      const res = await fetch(`${apiBase}/admin/linkedin/settings`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          access_token: accessTokenInput.trim() || null,
          person_urn: settings.person_urn || null,
          auto_post_enabled: Boolean(settings.auto_post_enabled),
          daily_post_time: settings.daily_post_time || "09:00",
          timezone: settings.timezone || "Asia/Karachi",
          tone: settings.tone || "",
          default_topics: settings.default_topics || "",
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.status) {
        if (payload.data?.settings) setSettings(payload.data.settings);
        throw new Error(payload.message || "Failed to save LinkedIn settings.");
      }
      setSettings(payload.data.settings);
      setAccessTokenInput("");
      showSuccess(payload.message || "LinkedIn settings saved.");
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestConnection = async () => {
    setSavingSettings(true);
    showError("");
    showSuccess("");
    try {
      const res = await fetch(`${apiBase}/admin/linkedin/test-connection`, {
        method: "POST",
        headers,
      });
      const payload = await res.json();
      if (!res.ok || !payload.status) {
        throw new Error(payload.message || "LinkedIn connection test failed.");
      }
      setSettings(payload.data.settings);
      showSuccess(payload.message);
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleGenerateAi = async () => {
    setGenerating(true);
    showError("");
    try {
      const res = await fetch(`${apiBase}/admin/linkedin/generate`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          topic: topic.trim() || null,
          tone: settings.tone || null,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.status) {
        throw new Error(payload.message || "Failed to generate AI post.");
      }
      setTopic(payload.data.topic || topic);
      setContent(payload.data.content || "");
      setIsAiGenerated(true);
      showSuccess(`AI draft generated using ${payload.data.model}. Review or publish below!`);
    } catch (err) {
      showError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitPost = async (action) => {
    if (!content.trim()) {
      showError("Please write or generate post content first.");
      return;
    }
    if (action === "schedule" && !scheduledFor) {
      showError("Please choose a date & time to schedule the post.");
      return;
    }

    setSubmittingPost(true);
    showError("");
    showSuccess("");

    try {
      const formData = new FormData();
      if (topic.trim()) formData.append("topic", topic.trim());
      formData.append("content", content.trim());
      formData.append("action", action);
      if (action === "schedule" && scheduledFor) {
        formData.append("scheduled_for", scheduledFor);
      }
      if (settings.timezone) formData.append("timezone", settings.timezone);
      formData.append("is_ai_generated", isAiGenerated ? "1" : "0");
      mediaFiles.forEach((item) => {
        formData.append("media[]", item.file);
      });

      const multipartHeaders = { ...headers };
      delete multipartHeaders["Content-Type"];

      const res = await fetch(`${apiBase}/admin/linkedin/posts`, {
        method: "POST",
        headers: multipartHeaders,
        body: formData,
      });
      const payload = await res.json();
      if (!res.ok || !payload.status) {
        await loadLinkedInData();
        throw new Error(payload.message || "Failed to process post.");
      }

      setTopic("");
      setContent("");
      setScheduledFor("");
      setIsAiGenerated(false);
      clearMedia();
      showSuccess(payload.message);
      await loadLinkedInData();
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmittingPost(false);
    }
  };

  const handlePublishExisting = async (postId) => {
    setSubmittingPost(true);
    onError?.("");
    onNotify?.("");
    try {
      const res = await fetch(`${apiBase}/admin/linkedin/posts/${postId}/publish`, {
        method: "POST",
        headers,
      });
      const payload = await res.json();
      if (!res.ok || !payload.status) {
        await loadLinkedInData();
        throw new Error(payload.message || "Publish failed.");
      }
      onNotify?.(payload.message);
      await loadLinkedInData();
    } catch (err) {
      onError?.(err.message);
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      const res = await fetch(`${apiBase}/admin/linkedin/posts/${postId}`, {
        method: "DELETE",
        headers,
      });
      const payload = await res.json();
      if (!res.ok || !payload.status) {
        throw new Error(payload.message || "Delete failed.");
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      onNotify?.("Post deleted.");
    } catch (err) {
      onError?.(err.message);
    }
  };

  const cronUrl = `${apiBase}/cron/linkedin?secret=${settings.cron_secret}`;

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    onNotify?.(`${label} copied to clipboard.`);
  };

  return (
    <div className="space-y-8">
      {localError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {localError}
        </div>
      )}
      {localSuccess && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {localSuccess}
        </div>
      )}
      <div className="grid gap-8 xl:grid-cols-[1fr_1.1fr]">
        {/* Left Column: API Credentials & Daily Auto-Pilot Settings */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a66c2]/10 text-[#0a66c2]">
                <Linkedin size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#071633]">LinkedIn API & Daily Auto-Pilot</h2>
                <p className="text-xs text-slate-500">Connect your LinkedIn Developer App token & schedule daily AI posts.</p>
              </div>
            </div>

            {settings.has_token && settings.person_urn ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                <CheckCircle2 size={14} />
                Connected{settings.profile_name ? `: ${settings.profile_name}` : ""}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                <XCircle size={14} />
                Not Connected
              </span>
            )}
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            {!settings.has_token && (
              <div className="rounded-2xl border border-[#0a66c2]/20 bg-[#0a66c2]/5 p-3.5 text-xs text-slate-700">
                <div className="font-semibold text-[#071633] mb-1">One-time LinkedIn Account Authorization</div>
                Your server&apos;s <span className="font-mono">Client ID</span> &amp; <span className="font-mono">Secret</span> identify the app. Click <strong>Connect with LinkedIn</strong> below to authorize your profile once.
              </div>
            )}

            <details className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
              <summary className="cursor-pointer text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound size={13} /> Manual Access Token / Person URN (Optional)
                </span>
                {settings.has_token && (
                  <span className="font-mono text-[11px] text-emerald-700">Saved ({settings.masked_token})</span>
                )}
              </summary>
              <div className="mt-3 space-y-3">
                <div>
                  <input
                    type="password"
                    value={accessTokenInput}
                    onChange={(e) => setAccessTokenInput(e.target.value)}
                    placeholder={settings.has_token ? "Leave blank to keep existing token, or paste new token" : "Paste LinkedIn OAuth 2.0 Access Token"}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4d61b7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Person URN (auto-detected on connect/save)</label>
                  <input
                    type="text"
                    value={settings.person_urn || ""}
                    onChange={(e) => setSettings((s) => ({ ...s, person_urn: e.target.value }))}
                    placeholder="urn:li:person:XXXXXXXX"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-700 outline-none focus:border-[#4d61b7]"
                  />
                </div>
              </div>
            </details>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Bot size={18} className="text-[#4d61b7]" />
                  <div>
                    <div className="text-sm font-bold text-[#071633]">Enable Daily AI Auto-Posting</div>
                    <div className="text-xs text-slate-500">Automatically generates & publishes 1 post every day at your chosen time.</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(settings.auto_post_enabled)}
                  onChange={(e) => setSettings((s) => ({ ...s, auto_post_enabled: e.target.checked }))}
                  className="h-5 w-5 rounded accent-[#071633]"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Daily Post Time (24h)</label>
                  <input
                    type="time"
                    value={settings.daily_post_time || "09:00"}
                    onChange={(e) => setSettings((s) => ({ ...s, daily_post_time: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#4d61b7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Timezone</label>
                  <select
                    value={settings.timezone || "Asia/Karachi"}
                    onChange={(e) => setSettings((s) => ({ ...s, timezone: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#4d61b7]"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Writing Tone</label>
                <input
                  type="text"
                  value={settings.tone || ""}
                  onChange={(e) => setSettings((s) => ({ ...s, tone: e.target.value }))}
                  placeholder="Professional, insightful, and practical"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#4d61b7]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Daily Topics Pool (one per line)</label>
                <textarea
                  rows={4}
                  value={settings.default_topics || ""}
                  onChange={(e) => setSettings((s) => ({ ...s, default_topics: e.target.value }))}
                  placeholder="AI Agents & Business Automation&#10;Custom Web & Mobile App Engineering"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#4d61b7]"
                />
              </div>

              {settings.last_auto_posted_date && (
                <div className="text-xs text-slate-500">
                  Last daily auto-post run: <span className="font-semibold text-slate-700">{settings.last_auto_posted_date}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center rounded-xl bg-[#071633] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4d61b7] disabled:opacity-60"
              >
                <Save className="mr-2 h-4 w-4" />
                {savingSettings ? "Saving..." : "Save Settings"}
              </button>
              <button
                type="button"
                onClick={handleConnectOAuth}
                disabled={savingSettings}
                className="inline-flex items-center rounded-xl bg-[#0a66c2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#084d93] disabled:opacity-60"
              >
                <Linkedin className="mr-2 h-4 w-4" />
                Connect with LinkedIn
              </button>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={savingSettings || !settings.has_token}
                className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Test Connection
              </button>
            </div>
          </form>

          {/* Server Cron Info */}
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600 space-y-2">
            <div className="font-bold text-[#071633]">Server Cron Setup (Run every minute on cPanel/VPS)</div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-slate-200 font-mono text-[11px]">
              <span className="truncate">* * * * * php /path/to/versenext_backend/artisan schedule:run &gt;&gt; /dev/null 2&gt;&amp;1</span>
              <button
                type="button"
                onClick={() => copyText("* * * * * php /path/to/versenext_backend/artisan schedule:run >> /dev/null 2>&1", "Artisan cron command")}
                className="shrink-0 text-[#4d61b7] hover:underline"
              >
                <Copy size={14} />
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-slate-200 font-mono text-[11px]">
              <span className="truncate">GET {cronUrl}</span>
              <button
                type="button"
                onClick={() => copyText(cronUrl, "Cron Webhook URL")}
                className="shrink-0 text-[#4d61b7] hover:underline"
              >
                <Copy size={14} />
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: AI Post Composer & Scheduler */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#071633]">AI Post Composer & Scheduler</h2>
              <p className="text-xs text-slate-500">Generate a post with Gemini AI, edit it, and publish now or schedule it.</p>
            </div>
          </div>

          <div className="space-y-4 flex-1">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic (optional — leave blank to pick from your pool)"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#4d61b7]"
              />
              <button
                type="button"
                onClick={handleGenerateAi}
                disabled={generating}
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#4d61b7] to-[#071633] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                {generating ? "Generating..." : "Generate with AI"}
              </button>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Post Content</span>
                <span className={content.length > 2800 ? "text-red-600" : "text-slate-400"}>{content.length} / 3000</span>
              </div>
              <textarea
                rows={9}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your LinkedIn post here or click 'Generate with AI'..."
                className="w-full rounded-2xl border border-slate-200 p-4 text-sm leading-6 outline-none focus:border-[#4d61b7]"
              />
            </div>

            {/* Multi-Image or Video Upload & Preview */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <ImagePlus size={14} /> Attach Images (1–9) or Video (1)
                </span>
                {mediaFiles.length > 0 && (
                  <button type="button" onClick={clearMedia} className="text-red-600 hover:underline">
                    Clear all ({mediaFiles.length})
                  </button>
                )}
              </div>

              {mediaFiles.length > 0 ? (
                <div className="space-y-3">
                  {mediaFiles[0].isVideo ? (
                    <div className="relative inline-block w-full rounded-2xl border border-slate-200 bg-slate-900 p-2">
                      <video
                        src={mediaFiles[0].url}
                        controls
                        className="max-h-56 w-full rounded-xl object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => removeMediaAt(0)}
                        className="absolute right-3 top-3 rounded-full bg-red-600 p-1 text-white shadow hover:bg-red-700"
                        title="Remove video"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {mediaFiles.map((item, idx) => (
                        <div key={idx} className="relative rounded-2xl border border-slate-200 bg-slate-50 p-1.5">
                          <img
                            src={item.url}
                            alt={`Attachment ${idx + 1}`}
                            className="h-24 w-24 rounded-xl object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeMediaAt(idx)}
                            className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white shadow hover:bg-red-700"
                            title="Remove image"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                      {mediaFiles.length < 9 && (
                        <label className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 text-[11px] font-semibold text-slate-600 hover:border-[#4d61b7] hover:bg-[#eef1ff]/40">
                          <ImagePlus size={18} className="text-[#4d61b7]" />
                          <span>Add more</span>
                          <input
                            type="file"
                            multiple
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleMediaChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3 text-xs font-semibold text-slate-600 transition hover:border-[#4d61b7] hover:bg-[#eef1ff]/40">
                  <ImagePlus size={16} className="text-[#4d61b7]" />
                  <span>Click to upload 1 or multiple images (PNG, JPG, WebP) or 1 video (MP4, MOV, WebM)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
                    onChange={handleMediaChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-end pt-1">
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <Calendar size={13} /> Schedule Date & Time ({settings.timezone})
                </label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#4d61b7]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSubmitPost("draft")}
                  disabled={submittingPost}
                  className="inline-flex items-center rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitPost("schedule")}
                  disabled={submittingPost || !scheduledFor}
                  className="inline-flex items-center rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                >
                  <Clock className="mr-1.5 h-4 w-4" />
                  Schedule
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitPost("publish_now")}
                  disabled={submittingPost}
                  className="inline-flex items-center rounded-xl bg-[#0a66c2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#084d93] disabled:opacity-50"
                >
                  <Send className="mr-1.5 h-4 w-4" />
                  {submittingPost ? "Posting..." : "Publish Now"}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom: Queue & History */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#071633]">LinkedIn Post Queue & History</h2>
            <p className="text-xs text-slate-500">Scheduled, published, drafted, and failed LinkedIn posts.</p>
          </div>
          <button
            type="button"
            onClick={loadLinkedInData}
            disabled={loading}
            className="inline-flex items-center rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No LinkedIn posts yet. Generate or write your first post above!
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <div key={post.id} className="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-300">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={post.status} />
                    {post.is_ai_generated && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        <Sparkles size={11} /> AI
                      </span>
                    )}
                    {post.topic && <span className="text-xs font-semibold text-slate-600">{post.topic}</span>}
                  </div>

                  <div className="flex items-center gap-2">
                    {post.status !== "published" && (
                      <button
                        type="button"
                        onClick={() => handlePublishExisting(post.id)}
                        disabled={submittingPost}
                        className="inline-flex items-center rounded-lg bg-[#0a66c2]/10 px-2.5 py-1 text-xs font-semibold text-[#0a66c2] hover:bg-[#0a66c2]/20"
                      >
                        <Play size={12} className="mr-1" /> Publish Now
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      className="inline-flex items-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete post"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <p className="whitespace-pre-line text-sm text-slate-700 line-clamp-4">{post.content}</p>

                {Array.isArray(post.media_urls) && post.media_urls.length > 0 ? (
                  post.media_type === "video" ? (
                    <div className="mt-3">
                      <video
                        src={post.media_urls[0]}
                        controls
                        className="max-h-48 rounded-xl border border-slate-200 bg-slate-900"
                      />
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {post.media_urls.map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt={`Attached post media ${idx + 1}`}
                          className="h-24 w-24 rounded-xl border border-slate-200 object-cover"
                        />
                      ))}
                    </div>
                  )
                ) : post.image_url ? (
                  <div className="mt-3">
                    <img
                      src={post.image_url}
                      alt="Attached post media"
                      className="max-h-40 rounded-xl border border-slate-200 object-contain"
                    />
                  </div>
                ) : null}

                <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-500">
                  {post.scheduled_for && <span>Scheduled: {new Date(post.scheduled_for).toLocaleString()}</span>}
                  {post.published_at && <span>Published: {new Date(post.published_at).toLocaleString()}</span>}
                  {post.linkedin_post_urn && <span className="font-mono">URN: {post.linkedin_post_urn}</span>}
                </div>

                {post.error_message && (
                  <div className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-700">{post.error_message}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
