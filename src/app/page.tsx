"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EDITOR_TEMPLATES } from "@/data/presets";
import { AspectRatio, BrandKit, ProjectItem } from "@/types/editor";
import { deleteProjectFromDB, listProjectsFromDB } from "@/utils/projectStorage";
import {
  Bot,
  FolderKanban,
  Home as HomeIcon,
  LayoutTemplate,
  Palette,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

const STORAGE_PROJECTS_KEY = "editx_projects_v1";
const STORAGE_BRAND_KEY = "editx_brandkit_v1";

const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: "proj-1",
    name: "Summer Travel Reel",
    aspectRatio: "9:16",
    updatedAt: "Edited recently",
    gradient: "from-violet-600 to-indigo-900",
    templateId: "travel-reel",
  },
  {
    id: "proj-2",
    name: "Flash Sale Promo",
    aspectRatio: "1:1",
    updatedAt: "Edited yesterday",
    gradient: "from-orange-500 to-rose-900",
    templateId: "product-promo",
  },
  {
    id: "proj-3",
    name: "Gaming Highlights",
    aspectRatio: "16:9",
    updatedAt: "Edited 3 days ago",
    gradient: "from-cyan-600 to-blue-950",
    templateId: "gaming-highlight",
  },
];

const DEFAULT_BRAND: BrandKit = {
  brandName: "Edit-X Studio",
  primaryColor: "#7c3aed",
  accentColor: "#ec4899",
  watermarkText: "@mychannel",
};

type NavTab = "Home" | "My Projects" | "Templates" | "Brand Kit";

export default function Home() {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState<NavTab>("Home");
  const [search, setSearch] = useState("");
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [brandKit, setBrandKit] = useState<BrandKit>(DEFAULT_BRAND);
  const [showModal, setShowModal] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectRatio, setProjectRatio] = useState<AspectRatio>("16:9");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const id = window.setTimeout(async () => {
      try {
        const dbProjects = await listProjectsFromDB();
        const saved = localStorage.getItem(STORAGE_PROJECTS_KEY);
        const localProjects: ProjectItem[] = saved ? JSON.parse(saved) : DEFAULT_PROJECTS;
        const mergedMap = new Map<string, ProjectItem>();
        [...dbProjects, ...localProjects].forEach((p) => {
          if (!mergedMap.has(p.id)) mergedMap.set(p.id, p);
        });
        setProjects(Array.from(mergedMap.values()));

        const savedBrand = localStorage.getItem(STORAGE_BRAND_KEY);
        if (savedBrand) setBrandKit(JSON.parse(savedBrand));
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  function saveProjects(next: ProjectItem[]) {
    setProjects(next);
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function saveBrandKit(next: BrandKit) {
    setBrandKit(next);
    try {
      localStorage.setItem(STORAGE_BRAND_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    setNotice("Brand Kit saved!");
  }

  const filteredProjects = useMemo(
    () =>
      projects.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
      ),
    [projects, search]
  );

  function createProject() {
    const name = projectName.trim();
    if (!name) return;

    const newProject: ProjectItem = {
      id: `proj-${Date.now()}`,
      name,
      aspectRatio: projectRatio,
      updatedAt: "Created just now",
      gradient: "from-fuchsia-600 to-purple-950",
    };

    saveProjects([newProject, ...projects]);
    setProjectName("");
    setShowModal(false);
    router.push(
      `/editor?id=${encodeURIComponent(newProject.id)}&name=${encodeURIComponent(name)}&ratio=${encodeURIComponent(projectRatio)}`
    );
  }

  function openProject(project: ProjectItem) {
    const params = new URLSearchParams({
      id: project.id,
      name: project.name,
      ratio: project.aspectRatio,
    });
    if (project.templateId) {
      params.set("template", project.templateId);
    }
    router.push(`/editor?${params.toString()}`);
  }

  function deleteProject(id: string) {
    saveProjects(projects.filter((p) => p.id !== id));
    deleteProjectFromDB(id);
    setNotice("Project removed.");
  }

  const navItems: { name: NavTab; icon: React.ComponentType<{ className?: string }> }[] = [
    { name: "Home", icon: HomeIcon },
    { name: "My Projects", icon: FolderKanban },
    { name: "Templates", icon: LayoutTemplate },
    { name: "Brand Kit", icon: Palette },
  ];

  return (
    <main className="min-h-screen bg-[#090b12] text-white">
      <div className="flex min-h-screen flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="flex shrink-0 flex-col border-b border-white/10 bg-[#0d1019] p-4 md:w-64 md:border-b-0 md:border-r md:p-6">
          <div className="mb-6 flex items-center gap-3 md:mb-10">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-lg font-black">
              X
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">EDIT-X</h1>
              <p className="text-xs text-gray-500">Video Studio</p>
            </div>
          </div>

          <nav className="flex gap-2 overflow-x-auto md:flex-col md:space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.name}
                  onClick={() => setActiveNav(item.name)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition ${
                    activeNav === item.name
                      ? "bg-violet-600/20 font-semibold text-violet-300"
                      : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.name}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:block">
            <Sparkles className="mb-2 h-5 w-5 text-violet-300" />
            <h3 className="text-sm font-semibold">{brandKit.brandName}</h3>
            <p className="mt-1 text-xs leading-5 text-gray-500">
              Templates, animations, stickers, voiceover & real video export.
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-8">
            <div>
              <div className="text-xs text-gray-500">Workspace / {activeNav}</div>
              <h2 className="mt-0.5 text-xl font-semibold">{activeNav}</h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 sm:flex">
                <Search className="mr-2 h-4 w-4 text-gray-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search projects..."
                  className="w-40 bg-transparent text-sm outline-none placeholder:text-gray-600"
                />
              </div>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" /> New Project
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">
            {activeNav === "Home" && (
              <>
                <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#28205a] via-[#171735] to-[#111321] p-7 sm:p-10">
                  <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
                  <div className="relative max-w-2xl">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs text-violet-200">
                      <Sparkles className="h-3.5 w-3.5" /> EDIT-X STUDIO
                    </div>
                    <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
                      Create videos.
                      <br />
                      <span className="text-violet-300">Tell your story.</span>
                    </h1>
                    <p className="mt-4 max-w-lg text-sm leading-6 text-gray-300">
                      Multi-track timeline, animated text, stickers & emojis,
                      templates, voiceover recorder, filters, and instant export.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        onClick={() =>
                          router.push(
                            `/editor?id=${encodeURIComponent(`proj-${Date.now()}`)}&name=${encodeURIComponent("AI Video Project")}&tab=ai`
                          )
                        }
                        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:from-violet-400 hover:to-fuchsia-500"
                      >
                        <Bot className="h-4 w-4" /> Create with AI (Free)
                      </button>
                      <button
                        onClick={() => setShowModal(true)}
                        className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#17152e] transition hover:bg-violet-100"
                      >
                        + Create New Project
                      </button>
                      <button
                        onClick={() => setActiveNav("Templates")}
                        className="rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                      >
                        Browse Templates
                      </button>
                    </div>
                  </div>
                </section>

                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Recent Projects</h2>
                    <button
                      onClick={() => setActiveNav("My Projects")}
                      className="text-sm text-violet-300 hover:text-violet-200"
                    >
                      View all →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredProjects.slice(0, 6).map((project) => (
                      <div
                        key={project.id}
                        className="group overflow-hidden rounded-2xl border border-white/10 bg-[#121521] transition hover:-translate-y-1 hover:border-violet-400/40"
                      >
                        <button
                          onClick={() => openProject(project)}
                          className={`relative flex aspect-video w-full items-center justify-center bg-gradient-to-br ${project.gradient}`}
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/30 backdrop-blur transition group-hover:scale-110">
                            <Play className="h-5 w-5 fill-white text-white" />
                          </div>
                          <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium">
                            {project.aspectRatio}
                          </span>
                        </button>
                        <div className="flex items-center justify-between p-4">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold">
                              {project.name}
                            </h3>
                            <p className="mt-1 text-xs text-gray-500">
                              {project.updatedAt}
                            </p>
                          </div>
                          <button
                            onClick={() => deleteProject(project.id)}
                            className="rounded-lg p-2 text-gray-500 hover:bg-rose-500/10 hover:text-rose-400"
                            title="Delete project"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {activeNav === "My Projects" && (
              <section>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredProjects.map((project) => (
                    <div
                      key={project.id}
                      className="group overflow-hidden rounded-2xl border border-white/10 bg-[#121521] transition hover:border-violet-400/40"
                    >
                      <button
                        onClick={() => openProject(project)}
                        className={`relative flex aspect-video w-full items-center justify-center bg-gradient-to-br ${project.gradient}`}
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/30">
                          <Play className="h-5 w-5 fill-white text-white" />
                        </div>
                        <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-0.5 text-xs">
                          {project.aspectRatio}
                        </span>
                      </button>
                      <div className="flex items-center justify-between p-4">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold">
                            {project.name}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            {project.updatedAt}
                          </p>
                        </div>
                        <button
                          onClick={() => deleteProject(project.id)}
                          className="rounded-lg p-2 text-gray-500 hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredProjects.length === 0 && (
                    <div className="col-span-full rounded-2xl border border-dashed border-white/20 p-10 text-center text-sm text-gray-500">
                      No matching projects found.
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeNav === "Templates" && (
              <section>
                <p className="mb-5 text-sm text-gray-400">
                  Pick any ready-made template to open it directly in the editor with animations, stickers, and styling applied.
                </p>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {EDITOR_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="overflow-hidden rounded-2xl border border-white/10 bg-[#121521] transition hover:-translate-y-1 hover:border-violet-400/50"
                    >
                      <div
                        className="flex aspect-video flex-col justify-between p-4"
                        style={{ background: tpl.gradient }}
                      >
                        <div className="flex justify-between">
                          <span className="rounded-md bg-black/50 px-2 py-0.5 text-xs font-medium">
                            {tpl.category}
                          </span>
                          <span className="rounded-md bg-black/50 px-2 py-0.5 text-xs font-mono">
                            {tpl.aspectRatio}
                          </span>
                        </div>
                        <div className="text-lg font-extrabold drop-shadow">
                          {tpl.texts[0]?.text}
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="text-sm font-semibold">{tpl.name}</h3>
                        <p className="mt-1 text-xs text-gray-400">
                          {tpl.description}
                        </p>
                        <button
                          onClick={() =>
                            router.push(
                              `/editor?template=${encodeURIComponent(tpl.id)}&name=${encodeURIComponent(tpl.name)}&ratio=${encodeURIComponent(tpl.aspectRatio)}`
                            )
                          }
                          className="mt-4 w-full rounded-xl bg-violet-600 py-2.5 text-xs font-semibold hover:bg-violet-500"
                        >
                          Use This Template
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeNav === "Brand Kit" && (
              <section className="max-w-xl rounded-2xl border border-white/10 bg-[#121521] p-6">
                <h3 className="text-base font-semibold">Your Brand Kit</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Save your default studio name, brand colors, and watermark handle.
                </p>

                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs text-gray-400">
                      Brand / Channel Name
                    </label>
                    <input
                      value={brandKit.brandName}
                      onChange={(e) =>
                        setBrandKit({ ...brandKit, brandName: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#090b12] px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1.5 block text-xs text-gray-400">
                        Primary Color
                      </label>
                      <input
                        type="color"
                        value={brandKit.primaryColor}
                        onChange={(e) =>
                          setBrandKit({ ...brandKit, primaryColor: e.target.value })
                        }
                        className="h-10 w-full cursor-pointer rounded-lg bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-gray-400">
                        Accent Color
                      </label>
                      <input
                        type="color"
                        value={brandKit.accentColor}
                        onChange={(e) =>
                          setBrandKit({ ...brandKit, accentColor: e.target.value })
                        }
                        className="h-10 w-full cursor-pointer rounded-lg bg-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs text-gray-400">
                      Default Watermark / Handle
                    </label>
                    <input
                      value={brandKit.watermarkText}
                      onChange={(e) =>
                        setBrandKit({ ...brandKit, watermarkText: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#090b12] px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
                    />
                  </div>

                  <button
                    onClick={() => saveBrandKit(brandKit)}
                    className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold hover:bg-violet-500"
                  >
                    Save Brand Kit
                  </button>
                </div>
              </section>
            )}
          </div>
        </section>
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151827] p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create New Project</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-xl text-gray-400 hover:text-white"
              >
                ×
              </button>
            </div>

            <label className="mb-1.5 block text-xs text-gray-400">Project Name</label>
            <input
              autoFocus
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") createProject();
              }}
              placeholder="e.g. Travel Vlog #1"
              className="w-full rounded-xl border border-white/10 bg-[#0c0f19] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />

            <label className="mb-1.5 mt-4 block text-xs text-gray-400">Aspect Ratio</label>
            <select
              value={projectRatio}
              onChange={(e) => setProjectRatio(e.target.value as AspectRatio)}
              className="w-full rounded-xl border border-white/10 bg-[#0c0f19] px-4 py-2.5 text-sm outline-none"
            >
              <option value="16:9">16:9 YouTube / Landscape</option>
              <option value="9:16">9:16 Reels / Shorts / TikTok</option>
              <option value="1:1">1:1 Square</option>
              <option value="4:5">4:5 Portrait</option>
            </select>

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
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold hover:bg-violet-500 disabled:opacity-40"
              >
                Create & Open Editor
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-violet-400/30 bg-[#20233a] px-4 py-3 text-sm text-white shadow-xl">
          <div className="flex items-center gap-3">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} className="text-gray-400 hover:text-white">
              ×
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
