import { useEffect, useMemo, useRef, useState } from "react";
import * as echarts from "echarts";

const GITHUB_USER = "shreeramk";

type GithubUser = {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  twitter_username: string | null;
  public_repos: number;
  followers: number;
  following: number;
};

type Contribution = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

type ContributionsResponse = {
  total: Record<string, number>;
  contributions: Contribution[];
};


const tabs = ["Overview", "Repositories", "Projects", "Packages"] as const;

type Tab = (typeof tabs)[number];

const repoCards = [
  {
    name: "Complete-Python-3-Bootcamp",
    forkedFrom: "Pierian-Data/Complete-Python-3-Bootcamp",
    desc: "Course Files for Complete Python 3 Bootcamp Course on Udemy",
    lang: "Jupyter Notebook",
    tag: "Public",
  },
  {
    name: "flutter_login_ui",
    forkedFrom: "MarcusNg/flutter_login_ui",
    desc: "https://youtu.be/6kaEbTfb444",
    lang: "Dart",
    tag: "Public",
  },
  {
    name: "gitignore",
    forkedFrom: "github/gitignore",
    desc: "A collection of useful .gitignore templates",
    lang: "Text",
    tag: "Public",
  },
  {
    name: "node-opcua-logger",
    forkedFrom: "coussej/node-opcua-logger",
    desc: "An OPCUA Client for logging data to InfluxDB!",
    lang: "JavaScript",
    tag: "Public",
  },
  {
    name: "kafkajs",
    forkedFrom: "tulios/kafkajs",
    desc: "A modern Apache Kafka client for node.js",
    lang: "JavaScript",
    tag: "Public",
  },
  {
    name: "node-opcua-1",
    forkedFrom: "node-opcua/node-opcua",
    desc: "An implementation of a OPC UA stack fully written in javascript and nodejs - http://node-opcua.github.io/",
    lang: "TypeScript",
    tag: "Public",
  },
];

const activityHighlights = [
  {
    title: "Contributed to",
    desc: "UptimeAI/uptime_webapp, UptimeAI/uptime_server, UptimeAI/uptime_ml",
  },
  {
    title: "Issue activity",
    desc: "83% commits, 0% issues, 17% pull requests",
  },
];

function buildHeatmap(contributions: Contribution[]) {
  if (!contributions.length) {
    return {
      data: [] as [number, number, number][],
      weeks: 0,
      monthLabels: [] as string[],
    };
  }

  const sorted = [...contributions].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const firstDate = new Date(sorted[0].date);
  const start = new Date(firstDate);
  start.setDate(firstDate.getDate() - firstDate.getDay());

  const data: [number, number, number][] = [];
  let maxWeek = 0;

  for (const item of sorted) {
    const date = new Date(item.date + "T00:00:00");
    const day = (date.getDay() + 6) % 7;
    const week = Math.floor(
      (date.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000),
    );
    maxWeek = Math.max(maxWeek, week);
    data.push([week, day, item.count]);
  }

  const weeks = maxWeek + 1;
  const monthLabels = new Array(weeks).fill("");
  for (const item of sorted) {
    const date = new Date(item.date + "T00:00:00");
    if (date.getDate() <= 7 && (date.getDay() + 6) % 7 === 0) {
      const week = Math.floor(
        (date.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000),
      );
      monthLabels[week] = date.toLocaleString("en-US", { month: "short" });
    }
  }

  return { data, weeks, monthLabels };
}

function Heatmap({ data }: { data: Contribution[] }) {
  const chartRef = useRef<HTMLDivElement | null>(null);

  const { chartData, monthLabels } = useMemo(() => {
    const built = buildHeatmap(data);
    return {
      chartData: built.data,
      monthLabels: built.monthLabels,
    };
  }, [data]);

  useEffect(() => {
    if (!chartRef.current) return;
    const chart = echarts.init(chartRef.current);

    chart.setOption({
      grid: {
        top: 16,
        left: 36,
        right: 24,
        bottom: 20,
      },
      xAxis: {
        type: "category",
        data: monthLabels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#8c8c8c", fontSize: 10 },
      },
      yAxis: {
        type: "category",
        data: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: "#8c8c8c",
          fontSize: 10,
          formatter: (value: string) =>
            value === "Mon" || value === "Wed" || value === "Fri" ? value : "",
        },
      },
      visualMap: {
        show: false,
        min: 0,
        max: 10,
        inRange: {
          color: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
        },
      },
      tooltip: {
        borderWidth: 0,
        backgroundColor: "#1f2430",
        textStyle: { color: "#ffffff", fontSize: 12 },
        formatter: (params: { value: [number, number, number] }) => {
          const value = params.value?.[2] ?? 0;
          return `${value} contributions`;
        },
      },
      series: [
        {
          type: "heatmap",
          data: chartData,
          itemStyle: {
            borderRadius: 2,
            borderWidth: 1,
            borderColor: "#ffffff",
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 4,
              shadowColor: "rgba(0,0,0,0.2)",
            },
          },
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      chart.dispose();
    };
  }, [chartData, monthLabels]);

  return <div ref={chartRef} className="heatmap" />;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [profile, setProfile] = useState<GithubUser | null>(null);
  const [contribs, setContribs] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);

  const isShreeramk = (profile?.login ?? GITHUB_USER) === "shreeramk";
  const withFallback = (
    value: string | number | null | undefined,
    fallback: string,
  ) => value ?? (isShreeramk ? fallback : "-");
  const repoCount =
    profile?.public_repos ?? (isShreeramk ? 31 : null);

  const contributionTotal = useMemo(() => {
    if (!contribs.length) return 0;
    return contribs.reduce((sum, item) => sum + item.count, 0);
  }, [contribs]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const [profileRes, contribRes] = await Promise.all([
          fetch(`https://api.github.com/users/${GITHUB_USER}`),
          fetch(
            `https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`,
          ),
        ]);

        if (!profileRes.ok || !contribRes.ok) {
          throw new Error("API error");
        }

        const profileData: GithubUser = await profileRes.json();
        const contribData: ContributionsResponse = await contribRes.json();

        if (mounted) {
          setProfile(profileData);
          setContribs(contribData.contributions);
        }
      } catch (error) {
        if (mounted) {
          setProfile(null);
          setContribs([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-btn ghost" aria-label="Menu">
            <span className="icon">☰</span>
          </button>
          <div className="brand">
            <span className="github-mark" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
            </span>
            <span>{withFallback(profile?.login ?? GITHUB_USER, "shreeramk")}</span>
          </div>
        </div>
        <div className="search">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input placeholder="Type / to search" />
            <span className="search-hint">/</span>
          </div>
        </div>
        <div className="actions">
          <button className="icon-btn ghost" aria-label="People">
            👥
          </button>
          <button className="icon-btn ghost" aria-label="Add">
            +
          </button>
          <button className="icon-btn ghost" aria-label="Issues">
            ⓘ
          </button>
          <button className="icon-btn ghost" aria-label="Notifications">
            🔔
          </button>
          <button
            className="avatar-small"
            aria-label="Profile"
            style={{
              backgroundImage: `url(${profile?.avatar_url || "https://avatars.githubusercontent.com/u/1?v=4"})`,
            }}
          />
        </div>
      </header>

      <nav className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={tab === activeTab ? "tab active" : "tab"}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            {tab === "Repositories" && (
              <span className="tab-count">{repoCount ?? "-"}</span>
            )}
          </button>
        ))}
      </nav>

      <main className="layout">
        <aside className="profile">
          <div className="avatar-wrap">
            <img
              src={
                profile?.avatar_url ||
                "https://avatars.githubusercontent.com/u/1?v=4"
              }
              alt="avatar"
            />
            <span className="status" />
          </div>
          <h1>{withFallback(profile?.name, "Shreeram Kushwaha")}</h1>
          <p className="username">
            {withFallback(profile?.login ?? GITHUB_USER, "shreeramk")}
          </p>
          <p className="bio">
            {withFallback(
              profile?.bio,
              "Director of Engineering @UptimeAI. Python, Angular, JavaScript, NodeJS, MongoDB, Linux, AWS, MySQL, HTML5, CSS",
            )}
          </p>

          <button className="outline">Edit profile</button>

          <div className="followers">
            <span>👥</span>
            <span>
              {withFallback(profile?.followers, "11")} followers ·{" "}
              {withFallback(profile?.following, "3")} following
            </span>
          </div>

          <ul className="info-list">
            <li>
              <span>🏢</span>
              <span>{withFallback(profile?.company, "UptimeAI")}</span>
            </li>
            <li>
              <span>📍</span>
              <span>{withFallback(profile?.location, "Bangalore, India")}</span>
            </li>
            <li>
              <span>✉️</span>
              <span>{withFallback(profile?.blog, "shreeramk@gmail.com")}</span>
            </li>
            <li>
              <span>🔗</span>
              <span>{withFallback(profile?.blog, "http://shreeramk.com")}</span>
            </li>
            <li>
              <span>🐦</span>
              <span>
                {withFallback(
                  profile?.twitter_username
                    ? `@${profile.twitter_username}`
                    : null,
                  "@grom_fret",
                )}
              </span>
            </li>
          </ul>

          <section className="card">
            <h3>Achievements</h3>
            <div className="badge-row">
              {isShreeramk ? (
                <>
                  <span className="badge">YOLO</span>
                  <span className="badge">Galaxy</span>
                  <span className="badge">Arctic</span>
                  <span className="badge">Starstruck</span>
                </>
              ) : (
                <span className="badge">-</span>
              )}
            </div>
          </section>

          <section className="card">
            <h3>Organizations</h3>
            <div className="orgs">
              {isShreeramk ? (
                <>
                  <div className="org">UptimeAI</div>
                  <div className="org">TimeScale</div>
                </>
              ) : (
                <div className="org">-</div>
              )}
            </div>
          </section>
        </aside>

        <section className="content">
          {activeTab !== "Overview" && (
            <div className="empty-state">
              <h2>{activeTab}</h2>
              <p>Tabs are wired up. Content will live here.</p>
            </div>
          )}

          {activeTab === "Overview" && (
            <>
              <section className="panel">
                <div className="panel-header">
                  <h2>Popular repositories</h2>
                  <button className="link-btn">Customize your pins</button>
                </div>
                <div className="repo-grid">
                  {repoCards.map((repo) => (
                    <article key={repo.name} className="repo-card">
                      <div className="repo-title">
                        <span className="repo-name">{repo.name}</span>
                        <span className="pill">{repo.tag}</span>
                      </div>
                      <div className="repo-forked">
                        Forked from{" "}
                        <span className="repo-forked-link">
                          {repo.forkedFrom}
                        </span>
                      </div>
                      <p>{repo.desc}</p>
                      <div className="repo-meta">
                        <span className="dot" data-lang={repo.lang} />
                        <span>{repo.lang}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <h2>
                    {loading
                      ? "Loading contributions..."
                      : `${contributionTotal.toLocaleString()} contributions in the last year`}
                  </h2>
                  <button className="pill">Contribution settings</button>
                </div>
                <div className="heatmap-wrap">
                  <Heatmap data={contribs} />
                </div>
                <div className="legend">
                  <span>Less</span>
                  <span className="legend-box" />
                  <span className="legend-box mid" />
                  <span className="legend-box high" />
                  <span>More</span>
                </div>
              </section>

              <section className="panel split">
                <div>
                  <h2>Activity overview</h2>
                  <div className="activity-github">
                    <div className="activity-item">
                      <span className="activity-icon">💻</span>
                      <div>
                        <div className="activity-title">
                          Contributed to{" "}
                          <span className="activity-link">
                            UptimeAI/uptime_webapp
                          </span>
                          ,{" "}
                          <span className="activity-link">
                            UptimeAI/uptime_server
                          </span>
                          ,{" "}
                          <span className="activity-link">
                            UptimeAI/uptime_ml
                          </span>
                        </div>
                        <div className="activity-subtle">
                          and 13 other repositories
                        </div>
                      </div>
                    </div>
                    <div className="activity-item">
                      <span className="activity-icon">🧾</span>
                      <div>
                        <div className="activity-title">Issue activity</div>
                        <div className="activity-subtle">
                          83% commits, 0% issues, 17% pull requests
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mini-graph github">
                  <div className="axis">
                    <span>Commits</span>
                    <span>Issues</span>
                    <span>Pull requests</span>
                  </div>
                  <div className="cross github">
                    <div className="cross-label top">Code review</div>
                    <div className="cross-label left">83% Commits</div>
                    <div className="cross-label right">Issues</div>
                    <div className="cross-label bottom">17% Pull requests</div>
                    <span className="dot" />
                    <span className="dot center" />
                  </div>
                </div>
              </section>

              <section className="panel">
                <h2>Contribution activity</h2>
                <div className="activity-timeline">
                  <div className="timeline-month">October 2025</div>
                  <div className="timeline-item">
                    <div className="timeline-icon">📄</div>
                    <div className="timeline-body">
                      <div className="timeline-title">
                        Created 56 commits in 11 repositories
                      </div>
                    </div>
                  </div>
                  <div className="timeline-item">
                    <div className="timeline-icon">🔀</div>
                    <div className="timeline-body">
                      <div className="timeline-title">
                        Opened 29 pull requests in 5 repositories
                      </div>
                      <div className="timeline-list">
                        <div className="timeline-row">
                          <span>UptimeAI/uptime_webapp</span>
                          <span className="pill purple">16</span>
                          <span className="timeline-status">merged</span>
                          <span className="pill green">1</span>
                          <span className="timeline-status">open</span>
                        </div>
                        <div className="timeline-row">
                          <span>UptimeAI/uptime_ml</span>
                          <span className="pill purple">6</span>
                          <span className="timeline-status">merged</span>
                        </div>
                        <div className="timeline-row">
                          <span>UptimeAI/uptime_scripts</span>
                          <span className="pill purple">4</span>
                          <span className="timeline-status">merged</span>
                        </div>
                        <div className="timeline-row">
                          <span>UptimeAI/uptime_engine</span>
                          <span className="pill purple">1</span>
                          <span className="timeline-status">merged</span>
                        </div>
                        <div className="timeline-row">
                          <span>UptimeAI/uptime_ml_encrypted</span>
                          <span className="pill purple">1</span>
                          <span className="timeline-status">merged</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <button className="activity-more">Show more activity</button>
              </section>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
