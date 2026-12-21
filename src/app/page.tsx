
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Project = {
  id: number;
  name: string;
  type: string;
  updated: string;
  color: string;
};

const initialProjects: Project[] = [
  {
    id: 1,
    name: "Summer Travel Reel",
    type: "Vertical Video · 9:16",
    updated: "Edited recently",
    color: "from-violet-600 to-indigo-900",
  },
  {
    id: 2,
    name: "Product Advertisement",
    type: "Landscape Video · 16:9",
    updated: "Edited yesterday",
    color: "from-orange-500 to-rose-900",
  },
  {
    id: 3,
    name: "Gaming Highlights",
    type: "Vertical Video · 9:16",
    updated: "Edited 3 days ago",
    color: "from-cyan-600 to-blue-950",
  },
];

const navItems = [
  { name: "Home", icon: "⌂" },
  { name: "My Projects", icon: "▤" },
  { name: "Templates", icon: "▦" },
  { name: "Brand Kit", icon: "◇" },
];

export default function Home() {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState("Home");
  const [search, setSearch] = useState("");
  const [projects, setProjects] = useState(initialProjects);
  const [showModal, setShowModal] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [notice, setNotice] = useState("");

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) =>
        project.name.toLowerCase().includes(search.toLowerCase())
      ),
    [projects, search]
  );

 
function createProject() {
  const name = projectName.trim();

  if (!name) return;

  const newProject: Project = {
    id: Date.now(),
    name,
    type: "New Video Project",
    updated: "Created just now",
    color: "from-fuchsia-600 to-purple-950",
  };

  setProjects((previous) => [newProject, ...previous]);
  setProjectName("");
  setShowModal(false);
  setActiveNav("My Projects");
  setNotice("Project created successfully!");

  router.push("/editor");
}


  function openProject(name: string) {
    setNotice(`${name} selected. Video editor is coming in the next step.`);
  }

  return (
    <main className="min-h-screen bg-[#090b12] text-white">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0d1019] p-6 md:flex md:flex-col">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xl font-bold">
              V
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">VIDEO STUDIO</h1>
              <p className="text-xs text-gray-500">Creative workspace</p>
            </div>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Workspace
          </p>

          <nav className="space-y-2">
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveNav(item.name);
                  setNotice(
                    item.name === "Home"
                      ? ""
                      : `${item.name} section selected. More features coming soon.`
                  );
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                  activeNav === item.name
                    ? "bg-violet-600/20 font-semibold text-violet-300"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                {item.name}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-2 text-lg">✦</div>
            <h3 className="text-sm font-semibold">Your creative space</h3>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              Create, edit and bring your video ideas to life.
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <section className="min-w-0 flex-1">
          {/* Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-8">
            <div>
              <div className="text-sm text-gray-500">Workspace / {activeNav}</div>
              <h2 className="mt-1 text-xl font-semibold">{activeNav}</h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 sm:flex">
                <span className="mr-2 text-gray-500">⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search projects..."
                  className="w-36 bg-transparent text-sm outline-none placeholder:text-gray-600"
                />
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 font-semibold">
                U
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-9 p-5 sm:p-8">
            {/* Hero */}
            <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#28205a] via-[#171735] to-[#111321] p-7 sm:p-10">
              <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />

              <div className="relative max-w-2xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs text-violet-200">
                  ✦ YOUR CREATIVE WORKSPACE
                </div>

                <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
                  Create videos.
                  <br />
                  <span className="text-violet-300">
                    Tell your story.
                  </span>
                </h1>

                <p className="mt-4 max-w-lg text-sm leading-6 text-gray-300 sm:text-base">
                  Bring your ideas to life with an easy-to-use video editing
                  workspace. Start creating something amazing today.
                </p>

                <button
                  onClick={() => setShowModal(true)}
                  className="mt-7 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#17152e] transition hover:bg-violet-100"
                >
                  + Create New Project
                </button>
              </div>
            </section>

            {/* Quick Actions */}
            <section>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Get Started</h2>
                <span className="text-xs text-gray-500">Quick actions</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  onClick={() => setShowModal(true)}
                  className="group rounded-2xl border border-white/10 bg-[#121521] p-5 text-left transition hover:border-violet-400/50 hover:bg-[#191d2d]"
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-2xl text-violet-300">
                    +
                  </div>
                  <h3 className="font-semibold">New Project</h3>
                  <p className="mt-2 text-sm text-gray-500">
                    Start editing a new video.
                  </p>
                </button>

                <button
                  onClick={() => {
                    setActiveNav("Templates");
                    setNotice("Template library will be added in a future step.");
                  }}
                  className="group rounded-2xl border border-white/10 bg-[#121521] p-5 text-left transition hover:border-pink-400/50 hover:bg-[#191d2d]"
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-pink-500/15 text-2xl text-pink-300">
                    ▦
                  </div>
                  <h3 className="font-semibold">Explore Templates</h3>
                  <p className="mt-2 text-sm text-gray-500">
                    Discover ready-made video designs.
                  </p>
                </button>

                <button
                  onClick={() => {
                    setActiveNav("My Projects");
                    setNotice("Here are your saved demo projects.");
                  }}
                  className="group rounded-2xl border border-white/10 bg-[#121521] p-5 text-left transition hover:border-cyan-400/50 hover:bg-[#191d2d] sm:col-span-2 lg:col-span-1"
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-2xl text-cyan-300">
                    ▤
                  </div>
                  <h3 className="font-semibold">My Projects</h3>
                  <p className="mt-2 text-sm text-gray-500">
                    Continue working on your videos.
                  </p>
                </button>
              </div>
            </section>

            {/* Projects */}
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Recent Projects</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Your latest creative work
                  </p>
                </div>

                <button
                  onClick={() => setActiveNav("My Projects")}
                  className="text-sm text-violet-300 hover:text-violet-200"
                >
                  View all →
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProjects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => openProject(project.name)}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#121521] text-left transition hover:-translate-y-1 hover:border-violet-400/40"
                  >
                    <div
                      className={`relative flex aspect-video items-center justify-center bg-gradient-to-br ${project.color}`}
                    >
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 bg-black/20 text-2xl backdrop-blur">
                        ▶
                      </div>
                      <span className="absolute bottom-3 right-3 rounded-md bg-black/50 px-2 py-1 text-xs text-white">
                        VIDEO
                      </span>
                    </div>

                    <div className="p-4">
                      <h3 className="truncate text-sm font-semibold">
                        {project.name}
                      </h3>
                      <p className="mt-2 text-xs text-gray-500">
                        {project.type}
                      </p>
                      <p className="mt-3 text-xs text-gray-600">
                        {project.updated}
                      </p>
                    </div>
                  </button>
                ))}

                {filteredProjects.length === 0 && (
                  <div className="col-span-full rounded-2xl border border-dashed border-white/20 p-8 text-center text-sm text-gray-500">
                    No projects found. Try another search.
                  </div>
                )}
              </div>
            </section>

            <footer className="border-t border-white/10 pt-6 text-center text-xs text-gray-600">
              VIDEO STUDIO · Your creative workspace
            </footer>
          </div>
        </section>
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151827] p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Create New Project</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-xl text-gray-400 hover:text-white"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <label className="mb-2 block text-sm text-gray-400">
              Project Name
            </label>
            <input
              autoFocus
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") createProject();
              }}
              placeholder="Enter your project name..."
              className="w-full rounded-xl border border-white/10 bg-[#0c0f19] px-4 py-3 text-sm outline-none focus:border-violet-500"
            />

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={createProject}
                disabled={!projectName.trim()}
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Create Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification */}
      {notice && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-violet-400/30 bg-[#20233a] px-5 py-4 text-sm text-white shadow-xl">
          <div className="flex items-center justify-between gap-4">
            <span>{notice}</span>
            <button
              onClick={() => setNotice("")}
              className="text-gray-400 hover:text-white"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
