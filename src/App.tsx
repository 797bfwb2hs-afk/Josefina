import React, { useState, useMemo, useEffect, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";
import AuthGate from "./Auth";
import {
  Home as HomeIcon,
  HeartPulse,
  Wallet,
  Gift,
  CalendarDays,
  NotebookPen,
  Plus,
  ListTodo,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  Circle,
  CheckCircle2,
  Menu,
  Target,
  Smile,
  Flame,
  Repeat,
  Trash2,
  Copy,
  Archive,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  Scale,
  Layers,
  Package,
  Link2,
  Star,
  History,
  ImageOff,
  LayoutGrid,
  ChevronUp,
  ChevronDown,
  Folder,
  Search,
  ListChecks,
  Heading2,
  Minus,
} from "lucide-react";

const PINKS = ["#F8EDEE", "#F2D9DF", "#E8BCC8", "#D89AAE", "#C97B93", "#A95F75"];
const BROWN = "#5C2E00";
const BROWN_LIGHT = "#8A5A2A";
const CREAM = "#FFFFFF";

const NAV = [
  { id: "home", label: "Home", icon: HomeIcon },
  { id: "bienestar", label: "Bienestar", icon: HeartPulse },
  { id: "finanzas", label: "Finanzas", icon: Wallet },
  { id: "wishlist", label: "Wishlist", icon: Gift },
  { id: "contenido", label: "Calendario", icon: CalendarDays },
  { id: "notas", label: "Notas", icon: NotebookPen },
];

const SECTION_INFO = {};

const TODO_LISTS = [
  { id: "hoy", label: "Hoy" },
  { id: "semana", label: "Esta semana" },
  { id: "mes", label: "Este mes" },
  { id: "algun_dia", label: "Algún día" },
  { id: "completadas", label: "Completadas" },
];

const FREQ_OPTIONS = [
  { id: "diario", label: "Todos los días" },
  { id: "lunes_viernes", label: "Lunes a viernes" },
  { id: "fines_semana", label: "Fines de semana" },
  { id: "dias_especificos", label: "Días específicos" },
  { id: "una_vez_semana", label: "Una vez por semana" },
  { id: "cada_x_dias", label: "Cada X días" },
];

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const CONTENT_STATUS = [
  { id: "ninguno", label: "Sin estado" },
  { id: "idea", label: "Idea" },
  { id: "en_proceso", label: "En proceso" },
  { id: "programado", label: "Programado" },
  { id: "publicado", label: "Publicado" },
];
const PLATFORMS = ["Instagram", "TikTok", "YouTube", "X", "Facebook", "LinkedIn", "Otro"];

function dateKey(d) {
  return d.toISOString().slice(0, 10);
}
function todayKey() {
  return dateKey(new Date());
}
function greeting() {
  const h = new Date().getHours();
  if (h < 6) return "Buenas noches";
  if (h < 13) return "Buen día";
  if (h < 20) return "Buenas tardes";
  return "Buenas noches";
}
function formatDate() {
  const d = new Date();
  const s = d.toLocaleDateString("es-UY", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function isRoutineToday(routine) {
  const day = new Date().getDay(); // 0 sun .. 6 sat
  if (routine.frequency === "lunes_viernes") return day >= 1 && day <= 5;
  if (routine.frequency === "fines_semana") return day === 0 || day === 6;
  if (routine.frequency === "dias_especificos" && routine.days) return routine.days.includes(day);
  return true;
}
function heatmapDays(weeks) {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const total = weeks * 7;
  for (let i = total - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}
function currentStreak(logs) {
  let streak = 0;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  while (logs[dateKey(d)]) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
function maxStreak(logs) {
  const keys = Object.keys(logs).filter((k) => logs[k]).sort();
  let max = 0, cur = 0, prev = null;
  for (const k of keys) {
    const d = new Date(k);
    if (prev && (d - prev) / 86400000 === 1) cur++; else cur = 1;
    max = Math.max(max, cur);
    prev = d;
  }
  return max;
}
function completionPct(logs, days) {
  const arr = heatmapDays(Math.ceil(days / 7));
  const slice = arr.slice(-days);
  const done = slice.filter((d) => logs[dateKey(d)]).length;
  return Math.round((done / days) * 100);
}
function monthGrid(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let lead = first.getDay() - 1;
  if (lead < 0) lead = 6;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  return cells;
}

function monthKeyOf(dateStr) {
  return dateStr ? dateStr.slice(0, 7) : "";
}
function monthKeyOfDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function formatMoney(n) {
  return "$" + Math.round(n || 0).toLocaleString("es-UY");
}
function monthLabel(d) {
  const s = d.toLocaleDateString("es-UY", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function nextColor(existing) {
  const i = existing.length;
  const goldenConj = 0.618033988749895;
  const t = (i * goldenConj) % 1;
  const lightness = 88 - t * 26; // 62%–88%, stays light enough for brown text on top
  const saturation = 42 + ((i * 7) % 20); // 42%–62%, gentle variation, same rose hue
  return `hsl(350, ${saturation}%, ${lightness}%)`;
}

function useAutosave(userId, key, valueObj, ready) {
  const serialized = JSON.stringify(valueObj);
  const timerRef = useRef(null);
  useEffect(() => {
    if (!ready || !userId) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      supabase
        .from("josefina_data")
        .upsert({ user_id: userId, key, value: JSON.parse(serialized), updated_at: new Date().toISOString() }, { onConflict: "user_id,key" })
        .then(({ error }) => {
          if (error) console.error("autosave failed", key, error);
        });
    }, 700);
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, key, serialized, ready]);
}

function Josefina({ userId }) {
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [active, setActive] = useState("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [objetivoDia, setObjetivoDia] = useState("");
  const [editingObjetivo, setEditingObjetivo] = useState(false);
  const [toast, setToast] = useState(null);

  // To Do
  const [categories, setCategories] = useState([]);
  const [tasks, setTasks] = useState([]);

  // Objetivos
  const [goals, setGoals] = useState([]);

  // Estado de ánimo
  const [moodStates, setMoodStates] = useState([]);
  const [moodLog, setMoodLog] = useState({});

  // Hábitos
  const [habits, setHabits] = useState([]);
  const [habitLogs, setHabitLogs] = useState({});

  // Rutinas
  const [routines, setRoutines] = useState([]);
  const [routineProgress, setRoutineProgress] = useState({});

  // Finanzas
  const [incomeCategories, setIncomeCategories] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);

  // Wishlist
  const [collections, setCollections] = useState([]);
  const [productCategories, setProductCategories] = useState([]);
  const [products, setProducts] = useState([]);

  // Contenido
  const [contentCategories, setContentCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [pipelineColumns, setPipelineColumns] = useState([]);

  // Notas
  const [folders, setFolders] = useState([]);
  const [subfolders, setSubfolders] = useState([]);
  const [notes, setNotes] = useState([]);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    async function loadAll() {
      const loadedData = {};
      const { data, error } = await supabase.from("josefina_data").select("key, value").eq("user_id", userId);
      if (error) {
        console.error("load failed", error);
      } else if (data) {
        for (const row of data) loadedData[row.key] = row.value;
      }
      if (cancelled) return;

      if (loadedData.home) {
        if (typeof loadedData.home.objetivoDia === "string") setObjetivoDia(loadedData.home.objetivoDia);
      }
      if (loadedData.bienestar) {
        const b = loadedData.bienestar;
        if (b.categories) setCategories(b.categories);
        if (b.tasks) setTasks(b.tasks);
        if (b.goals) setGoals(b.goals);
        if (b.moodStates) setMoodStates(b.moodStates);
        if (b.moodLog) setMoodLog(b.moodLog);
        if (b.habits) setHabits(b.habits);
        if (b.habitLogs) setHabitLogs(b.habitLogs);
        if (b.routines) setRoutines(b.routines);
        if (b.routineProgress) setRoutineProgress(b.routineProgress);
      }
      if (loadedData.finanzas) {
        const f = loadedData.finanzas;
        if (f.incomeCategories) setIncomeCategories(f.incomeCategories);
        if (f.incomes) setIncomes(f.incomes);
        if (f.expenseCategories) setExpenseCategories(f.expenseCategories);
        if (f.expenses) setExpenses(f.expenses);
        if (f.budgets) setBudgets(f.budgets);
      }
      if (loadedData.wishlist) {
        const w = loadedData.wishlist;
        if (w.collections) setCollections(w.collections);
        if (w.productCategories) setProductCategories(w.productCategories);
        if (w.products) setProducts(w.products);
      }
      if (loadedData.contenido) {
        const c = loadedData.contenido;
        if (c.contentCategories) setContentCategories(c.contentCategories);
        if (c.posts) setPosts(c.posts);
        if (c.pipelineColumns) setPipelineColumns(c.pipelineColumns);
      }
      if (loadedData.notas) {
        const n = loadedData.notas;
        if (n.folders) setFolders(n.folders);
        if (n.subfolders) setSubfolders(n.subfolders);
        if (n.notes) setNotes(n.notes);
      }
      setLoaded(true);
    }
    loadAll().catch(() => {
      if (!cancelled) {
        setLoadError(true);
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useAutosave(userId, "home", { objetivoDia }, loaded);
  useAutosave(userId, "bienestar", { categories, tasks, goals, moodStates, moodLog, habits, habitLogs, routines, routineProgress }, loaded);
  useAutosave(userId, "finanzas", { incomeCategories, incomes, expenseCategories, expenses, budgets }, loaded);
  useAutosave(userId, "wishlist", { collections, productCategories, products }, loaded);
  useAutosave(userId, "contenido", { contentCategories, posts, pipelineColumns }, loaded);
  useAutosave(userId, "notas", { folders, subfolders, notes }, loaded);

  const pendingTasks = useMemo(() => tasks.filter((t) => t.status !== "completada"), [tasks]);

  const todaysRoutines = useMemo(() => routines.filter(isRoutineToday), [routines]);
  const routinesDoneToday = useMemo(() => {
    return todaysRoutines.filter((r) => {
      const prog = (routineProgress[r.id] || {})[todayKey()] || {};
      return r.steps.length > 0 && r.steps.every((s) => prog[s.id]);
    }).length;
  }, [todaysRoutines, routineProgress]);

  const todaysMood = moodStates.find((m) => m.id === moodLog[todayKey()]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }
  function goTo(id) {
    setActive(id);
    setMobileMenuOpen(false);
  }
  function openNewTask(list) {
    setEditingTask({ id: null, title: "", desc: "", categoryId: categories[0]?.id || null, tags: "", date: "", time: "", reminder: false, status: "pendiente", list: list || "hoy" });
    setTaskModalOpen(true);
  }
  function openEditTask(task) {
    setEditingTask({ ...task });
    setTaskModalOpen(true);
  }
  function saveTask() {
    if (!editingTask.title.trim()) return;
    if (editingTask.id) {
      setTasks((t) => t.map((x) => (x.id === editingTask.id ? editingTask : x)));
    } else {
      setTasks((t) => [...t, { ...editingTask, id: Date.now() }]);
    }
    setTaskModalOpen(false);
  }
  function deleteTask(id) {
    setTasks((t) => t.filter((x) => x.id !== id));
    setTaskModalOpen(false);
  }
  function duplicateTask(task) {
    setTasks((t) => [...t, { ...task, id: Date.now(), title: task.title + " (copia)" }]);
    setTaskModalOpen(false);
  }
  function toggleTaskDone(id) {
    setTasks((t) =>
      t.map((task) =>
        task.id === id
          ? task.status === "completada"
            ? { ...task, status: "pendiente", list: task.list === "completadas" ? "hoy" : task.list }
            : { ...task, status: "completada", list: "completadas" }
          : task
      )
    );
  }

  function openNewPost(prefill) {
    setEditingPost({ id: null, title: "", date: "", time: "", platform: PLATFORMS[0], categoryId: contentCategories[0]?.id || null, tags: "", notes: "", status: "ninguno", columnId: pipelineColumns[0]?.id || null, ...(prefill || {}) });
    setPostModalOpen(true);
  }
  function openEditPost(post) {
    setEditingPost({ ...post });
    setPostModalOpen(true);
  }
  function savePost() {
    if (!editingPost.title.trim()) return;
    if (editingPost.id) setPosts((p) => p.map((x) => (x.id === editingPost.id ? editingPost : x)));
    else setPosts((p) => [...p, { ...editingPost, id: Date.now() }]);
    setPostModalOpen(false);
  }
  function deletePost() {
    setPosts((p) => p.filter((x) => x.id !== editingPost.id));
    setPostModalOpen(false);
  }
  function duplicatePost() {
    setPosts((p) => [...p, { ...editingPost, id: Date.now(), title: editingPost.title + " (copia)" }]);
    setPostModalOpen(false);
  }

  const todaysPosts = posts.filter((p) => p.date === todayKey());
  const pendingPosts = posts.filter((p) => p.status !== "publicado");

  if (!loaded) {
    return (
      <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', Inter, system-ui, sans-serif", background: CREAM, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10 }}>
        <span style={{ fontSize: 16, fontWeight: 700, color: BROWN }}>Josefina</span>
        <span style={{ fontSize: 13, color: "#A9877A" }}>Cargando tu información...</span>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', Inter, system-ui, sans-serif", background: CREAM, minHeight: "100vh", color: "#3A2A1E", display: "flex" }}>
      <style>{`
        .jf-scroll::-webkit-scrollbar { display: none; }
        .jf-scroll { scrollbar-width: none; }
        .jf-card { background: #ffffff; border-radius: 20px; padding: 20px; }
        .jf-tile { background: #F8EDEE; border-radius: 20px; padding: 20px; }
        .jf-btn-primary { background: ${BROWN}; color: #FFFFFF; border: none; border-radius: 14px; padding: 12px 18px; font-size: 14px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: opacity .15s ease; }
        .jf-btn-primary:hover { opacity: 0.88; }
        .jf-btn-secondary { background: #F8EDEE; color: ${BROWN}; border: none; border-radius: 14px; padding: 12px 18px; font-size: 14px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: opacity .15s ease; }
        .jf-btn-secondary:hover { opacity: 0.85; }
        .jf-btn-danger { background: none; color: #A95F75; border: 1.5px solid #E8BCC8; border-radius: 14px; padding: 10px 16px; font-size: 13px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; }
        .jf-nav-item { display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 14px; cursor: pointer; transition: background .15s ease; color: #F2D9DF; font-size: 14px; font-weight: 500; }
        .jf-nav-item:hover { background: rgba(255,255,255,0.08); }
        .jf-nav-item.active { background: rgba(255,255,255,0.16); color: #FFFFFF; }
        .jf-input { width: 100%; border: 1.5px solid #F2D9DF; border-radius: 12px; padding: 11px 14px; font-size: 14px; font-family: inherit; outline: none; background: #FFFFFF; color: #3A2A1E; box-sizing: border-box; }
        .jf-input:focus { border-color: #C97B93; }
        .jf-tab { padding: 8px 14px; border-radius: 12px; font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap; border: none; background: #F8EDEE; color: ${BROWN_LIGHT}; }
        .jf-tab.active { background: ${BROWN}; color: #FFFFFF; }
        .jf-swatch { width: 26px; height: 26px; border-radius: 8px; cursor: pointer; border: 2px solid transparent; }
        .jf-swatch.selected { border-color: ${BROWN}; }
        @media (min-width: 769px) { .jf-mobile-only { display: none !important; } }
        @media (max-width: 768px) { .jf-desktop-sidebar { display: none !important; } }
      `}</style>

      <aside className="jf-desktop-sidebar" style={{ width: 236, background: BROWN, minHeight: "100vh", position: "sticky", top: 0, padding: "28px 16px", display: "flex", flexDirection: "column", gap: 4, flexShrink: 0 }}>
        <div style={{ padding: "0 10px", marginBottom: 28 }}>
          <span style={{ color: "#FFFFFF", fontSize: 20, fontWeight: 700, letterSpacing: 0.2 }}>Josefina</span>
        </div>
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.id} className={`jf-nav-item ${active === item.id ? "active" : ""}`} onClick={() => goTo(item.id)}>
              <Icon size={18} strokeWidth={2} />
              {item.label}
            </div>
          );
        })}
      </aside>

      <div className="jf-mobile-only" style={{ position: "fixed", top: 0, left: 0, right: 0, height: 56, background: BROWN, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18px", zIndex: 30 }}>
        <span style={{ color: "#FFFFFF", fontSize: 17, fontWeight: 700 }}>Josefina</span>
        <button onClick={() => setMobileMenuOpen(true)} style={{ background: "none", border: "none", color: "#FFFFFF", padding: 6, cursor: "pointer" }} aria-label="Menú">
          <Menu size={22} />
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="jf-mobile-only" onClick={() => setMobileMenuOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(40,20,5,0.4)", zIndex: 40, display: "flex", justifyContent: "flex-end" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 250, background: BROWN, height: "100%", padding: "24px 16px", display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
              <button onClick={() => setMobileMenuOpen(false)} style={{ background: "none", border: "none", color: "#FFFFFF", cursor: "pointer" }} aria-label="Cerrar menú">
                <X size={20} />
              </button>
            </div>
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className={`jf-nav-item ${active === item.id ? "active" : ""}`} onClick={() => goTo(item.id)}>
                  <Icon size={18} strokeWidth={2} />
                  {item.label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <main className="jf-main jf-scroll" style={{ flex: 1, padding: "40px 32px 40px", maxWidth: 860, margin: "0 auto", width: "100%", boxSizing: "border-box" }}>
        <div className="jf-mobile-only" style={{ height: 56 }} />

        {active === "home" && (
          <HomeSection
            objetivoDia={objetivoDia} setObjetivoDia={setObjetivoDia}
            editingObjetivo={editingObjetivo} setEditingObjetivo={setEditingObjetivo}
            tasks={tasks} pendingTasks={pendingTasks} toggleTaskDone={toggleTaskDone}
            todaysRoutines={todaysRoutines} routinesDoneToday={routinesDoneToday} todaysMood={todaysMood}
            todaysPosts={todaysPosts} pendingPosts={pendingPosts}
            onNuevaTarea={() => openNewTask("hoy")}
            onNuevoContenido={() => openNewPost({ date: todayKey() })}
            onNuevaNota={() => { setNotes((n) => [...n, { id: Date.now(), folderId: folders[0]?.id || null, subfolderId: null, title: "Nueva nota", content: "", tags: "", createdAt: todayKey(), updatedAt: todayKey() }]); goTo("notas"); }}
            goTo={goTo}
          />
        )}

        {active === "bienestar" && (
          <BienestarSection
            categories={categories} setCategories={setCategories}
            tasks={tasks} openNewTask={openNewTask} openEditTask={openEditTask} toggleTaskDone={toggleTaskDone}
            goals={goals} setGoals={setGoals}
            moodStates={moodStates} setMoodStates={setMoodStates} moodLog={moodLog} setMoodLog={setMoodLog}
            habits={habits} setHabits={setHabits} habitLogs={habitLogs} setHabitLogs={setHabitLogs}
            routines={routines} setRoutines={setRoutines} routineProgress={routineProgress} setRoutineProgress={setRoutineProgress}
          />
        )}

        {active === "finanzas" && (
          <FinanzasSection
            incomeCategories={incomeCategories} setIncomeCategories={setIncomeCategories}
            incomes={incomes} setIncomes={setIncomes}
            expenseCategories={expenseCategories} setExpenseCategories={setExpenseCategories}
            expenses={expenses} setExpenses={setExpenses}
            budgets={budgets} setBudgets={setBudgets}
          />
        )}

        {active === "wishlist" && (
          <WishlistSection
            collections={collections} setCollections={setCollections}
            productCategories={productCategories} setProductCategories={setProductCategories}
            products={products} setProducts={setProducts}
          />
        )}

        {active === "contenido" && (
          <ContenidoSection
            contentCategories={contentCategories} setContentCategories={setContentCategories}
            posts={posts} openNewPost={openNewPost} openEditPost={openEditPost}
            pipelineColumns={pipelineColumns} setPipelineColumns={setPipelineColumns}
            tasks={tasks} taskCategories={categories} openEditTask={openEditTask}
          />
        )}

        {active === "notas" && (
          <NotasSection folders={folders} setFolders={setFolders} subfolders={subfolders} setSubfolders={setSubfolders} notes={notes} setNotes={setNotes} />
        )}

        {active !== "home" && active !== "bienestar" && active !== "finanzas" && active !== "wishlist" && active !== "contenido" && active !== "notas" && SECTION_INFO[active] && <PlaceholderSection {...SECTION_INFO[active]} />}
      </main>

      {taskModalOpen && editingTask && (
        <TaskModal
          task={editingTask} setTask={setEditingTask} categories={categories}
          onClose={() => setTaskModalOpen(false)} onSave={saveTask}
          onDelete={editingTask.id ? () => deleteTask(editingTask.id) : null}
          onDuplicate={editingTask.id ? () => duplicateTask(editingTask) : null}
        />
      )}

      {postModalOpen && editingPost && (
        <PostModal
          post={editingPost} setPost={setEditingPost} categories={contentCategories} columns={pipelineColumns}
          onClose={() => setPostModalOpen(false)} onSave={savePost}
          onDelete={editingPost.id ? deletePost : null}
          onDuplicate={editingPost.id ? duplicatePost : null}
        />
      )}

      {toast && (
        <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: BROWN, color: "#FFFFFF", padding: "10px 18px", borderRadius: 12, fontSize: 13, fontWeight: 500, zIndex: 60, whiteSpace: "nowrap" }}>
          {toast}
        </div>
      )}
    </div>
  );
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(40,20,5,0.4)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="jf-card jf-scroll" style={{ width: "100%", maxWidth: wide ? 480 : 380, maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: BROWN }}>{title}</span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#A97" }} aria-label="Cerrar"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "#A9877A", marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  );
}

function ColorPicker({ value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {PINKS.map((c) => (
        <div key={c} className={`jf-swatch ${value === c ? "selected" : ""}`} style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}

function TaskModal({ task, setTask, categories, onClose, onSave, onDelete, onDuplicate }) {
  return (
    <Modal title={task.id ? "Editar tarea" : "Nueva tarea"} onClose={onClose}>
      <Field label="Título">
        <input className="jf-input" autoFocus value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} />
      </Field>
      <Field label="Descripción (opcional)">
        <input className="jf-input" value={task.desc} onChange={(e) => setTask({ ...task, desc: e.target.value })} />
      </Field>
      <Field label="Lista">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {TODO_LISTS.map((l) => (
            <div key={l.id} className={`jf-tab ${task.list === l.id ? "active" : ""}`} onClick={() => setTask({ ...task, list: l.id })}>{l.label}</div>
          ))}
        </div>
      </Field>
      <Field label="Categoría">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {categories.map((c) => (
            <div
              key={c.id}
              onClick={() => setTask({ ...task, categoryId: c.id })}
              style={{
                display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
                borderRadius: 999, background: c.color, cursor: "pointer",
                border: task.categoryId === c.id ? `2px solid ${BROWN}` : "2px solid transparent",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>{c.name}</span>
            </div>
          ))}
          {categories.length === 0 && <span style={{ fontSize: 12, color: "#C9A9A9" }}>Creá una categoría primero</span>}
        </div>
      </Field>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}>
          <Field label="Fecha (opcional)"><input type="date" className="jf-input" value={task.date} onChange={(e) => setTask({ ...task, date: e.target.value })} /></Field>
        </div>
        <div style={{ flex: 1 }}>
          <Field label="Hora (opcional)"><input type="time" className="jf-input" value={task.time} onChange={(e) => setTask({ ...task, time: e.target.value })} /></Field>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
        <button className="jf-btn-primary" onClick={onSave}><Plus size={16} />Guardar</button>
        {onDuplicate && <button className="jf-btn-secondary" onClick={onDuplicate}><Copy size={16} />Duplicar</button>}
        {onDelete && <button className="jf-btn-danger" onClick={onDelete}><Trash2 size={15} />Eliminar</button>}
      </div>
    </Modal>
  );
}

function PostModal({ post, setPost, categories, columns, onClose, onSave, onDelete, onDuplicate }) {
  const selectedCat = categories.find((c) => c.id === post.categoryId);
  const needsPlatform = selectedCat?.type === "contenido";
  return (
    <Modal title={post.id ? "Editar" : "Agregar"} onClose={onClose} wide>
      <Field label="Título">
        <input className="jf-input" autoFocus value={post.title} onChange={(e) => setPost({ ...post, title: e.target.value })} />
      </Field>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}><Field label="Fecha"><input type="date" className="jf-input" value={post.date} onChange={(e) => setPost({ ...post, date: e.target.value })} /></Field></div>
        <div style={{ flex: 1 }}><Field label="Hora"><input type="time" className="jf-input" value={post.time} onChange={(e) => setPost({ ...post, time: e.target.value })} /></Field></div>
      </div>
      {needsPlatform && (
        <Field label="Plataforma">
          <select className="jf-input" value={post.platform} onChange={(e) => setPost({ ...post, platform: e.target.value })}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
      )}
      <Field label="Categoría">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {categories.map((c) => (
            <div key={c.id} onClick={() => setPost({ ...post, categoryId: c.id })} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: c.color, cursor: "pointer", border: post.categoryId === c.id ? `2px solid ${BROWN}` : "2px solid transparent" }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>{c.name}</span>
            </div>
          ))}
          {categories.length === 0 && <span style={{ fontSize: 12, color: "#C9A9A9" }}>Creá una categoría primero</span>}
        </div>
      </Field>
      {columns.length > 0 && (
        <Field label="Columna del pipeline">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {columns.map((c) => (
              <div key={c.id} className={`jf-tab ${post.columnId === c.id ? "active" : ""}`} onClick={() => setPost({ ...post, columnId: c.id })}>{c.name}</div>
            ))}
          </div>
        </Field>
      )}
      <Field label="Estado">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {CONTENT_STATUS.map((s) => (
            <div key={s.id} className={`jf-tab ${post.status === s.id ? "active" : ""}`} onClick={() => setPost({ ...post, status: s.id })}>{s.label}</div>
          ))}
        </div>
      </Field>
      <Field label="Etiquetas (opcional)"><input className="jf-input" value={post.tags} onChange={(e) => setPost({ ...post, tags: e.target.value })} placeholder="separadas por coma" /></Field>
      <Field label="Notas (opcional)"><input className="jf-input" value={post.notes} onChange={(e) => setPost({ ...post, notes: e.target.value })} /></Field>
      <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
        <button className="jf-btn-primary" onClick={onSave}><Plus size={16} />Guardar</button>
        {onDuplicate && <button className="jf-btn-secondary" onClick={onDuplicate}><Copy size={16} />Duplicar</button>}
        {onDelete && <button className="jf-btn-danger" onClick={onDelete}><Trash2 size={15} />Eliminar</button>}
      </div>
    </Modal>
  );
}

function HomeSection({ objetivoDia, setObjetivoDia, editingObjetivo, setEditingObjetivo, tasks, pendingTasks, toggleTaskDone, todaysRoutines, routinesDoneToday, todaysMood, todaysPosts, pendingPosts, onNuevaTarea, onNuevoContenido, onNuevaNota, goTo }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <div>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: BROWN, margin: 0 }}>{greeting()}</h1>
        <p style={{ fontSize: 14, color: "#A9877A", margin: "4px 0 16px" }}>{formatDate()}</p>
        {editingObjetivo ? (
          <input className="jf-input" autoFocus placeholder="¿Cuál es tu objetivo principal hoy?" value={objetivoDia} onChange={(e) => setObjetivoDia(e.target.value)} onBlur={() => setEditingObjetivo(false)} onKeyDown={(e) => e.key === "Enter" && setEditingObjetivo(false)} />
        ) : (
          <div className="jf-tile" onClick={() => setEditingObjetivo(true)} style={{ cursor: "text", display: "flex", alignItems: "center", gap: 10, padding: "14px 18px" }}>
            <Sparkles size={16} color="#A95F75" />
            <span style={{ fontSize: 14, color: objetivoDia ? BROWN : "#C97B93", fontWeight: 500 }}>{objetivoDia || "Tocá para definir tu objetivo principal de hoy"}</span>
          </div>
        )}
      </div>

      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 10px" }}>Mi día</h2>
        <div className="jf-card" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <MiDiaRow label="Tareas pendientes" value={pendingTasks.length ? `${pendingTasks.length} por hacer` : "Sin pendientes"} onClick={() => goTo("bienestar")} />
          <MiDiaRow label="Rutinas de hoy" value={todaysRoutines.length ? `${routinesDoneToday}/${todaysRoutines.length} completadas` : "Sin rutinas hoy"} onClick={() => goTo("bienestar")} />
          <MiDiaRow label="Contenido programado" value={todaysPosts.length ? `${todaysPosts.length} publicación${todaysPosts.length !== 1 ? "es" : ""}` : "Aún no creado"} onClick={() => goTo("contenido")} />
          <MiDiaRow label="Próximo evento" value={todaysPosts[0] ? todaysPosts[0].title : "Sin eventos"} onClick={() => goTo("contenido")} last />
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 10px" }}>Resumen</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
          <StatCard label="Tareas pendientes" value={pendingTasks.length} />
          <StatCard label="Contenido pendiente" value={pendingPosts.length} />
          <StatCard label="Rutinas completadas" value={`${routinesDoneToday}/${todaysRoutines.length}`} />
          <StatCard label="Ánimo de hoy" value={todaysMood ? `${todaysMood.emoji} ${todaysMood.name}` : "—"} />
        </div>
      </div>

      {tasks.length > 0 && (
        <div>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 10px" }}>Tareas rápidas</h2>
          <div className="jf-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {tasks.map((t) => (
              <div key={t.id} onClick={() => toggleTaskDone(t.id)} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                {t.status === "completada" ? <CheckCircle2 size={18} color="#A95F75" /> : <Circle size={18} color="#D89AAE" />}
                <span style={{ fontSize: 14, color: t.status === "completada" ? "#C9A9A9" : "#3A2A1E", textDecoration: t.status === "completada" ? "line-through" : "none" }}>{t.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 10px" }}>Accesos rápidos</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button className="jf-btn-primary" onClick={onNuevaTarea}><ListTodo size={16} />Nueva tarea</button>
          <button className="jf-btn-secondary" onClick={onNuevoContenido}><CalendarDays size={16} />Nuevo contenido</button>
          <button className="jf-btn-secondary" onClick={onNuevaNota}><NotebookPen size={16} />Nueva nota</button>
        </div>
      </div>
    </div>
  );
}

function MiDiaRow({ label, value, onClick, last }) {
  return (
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 4px", borderBottom: last ? "none" : "1px solid #F8EDEE", cursor: "pointer" }}>
      <span style={{ fontSize: 14, color: "#3A2A1E", fontWeight: 500 }}>{label}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 13, color: "#A9877A" }}>{value}</span>
        <ChevronRight size={15} color="#D89AAE" />
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="jf-tile" style={{ padding: "16px 18px" }}>
      <div style={{ fontSize: 12, color: "#A95F75", fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: BROWN }}>{value}</div>
    </div>
  );
}

function PlaceholderSection({ title, icon: Icon, desc }) {
  return (
    <div style={{ minHeight: "60vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 14, padding: "0 20px" }}>
      <div style={{ width: 56, height: 56, borderRadius: 18, background: "#F8EDEE", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon size={26} color={BROWN} />
      </div>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: BROWN, margin: 0 }}>{title}</h1>
      <p style={{ fontSize: 14, color: "#A9877A", maxWidth: 320, margin: 0, lineHeight: 1.6 }}>{desc}</p>
      <span style={{ fontSize: 12, fontWeight: 600, color: "#A95F75", background: "#F8EDEE", padding: "6px 14px", borderRadius: 999 }}>Próxima etapa</span>
    </div>
  );
}

/* ============ BIENESTAR ============ */

const BIENESTAR_MODULES = [
  { id: "todo", label: "To Do", icon: ListTodo },
  { id: "objetivos", label: "Objetivos", icon: Target },
  { id: "animo", label: "Ánimo", icon: Smile },
  { id: "habitos", label: "Hábitos", icon: Flame },
  { id: "rutinas", label: "Rutinas", icon: Repeat },
];

function BienestarSection(props) {
  const [module, setModule] = useState("todo");
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: BROWN, margin: "0 0 16px" }}>Bienestar</h1>
      <div className="jf-scroll" style={{ display: "flex", gap: 8, marginBottom: 24, overflowX: "auto" }}>
        {BIENESTAR_MODULES.map((m) => (
          <div key={m.id} className={`jf-tab ${module === m.id ? "active" : ""}`} style={{ display: "flex", alignItems: "center", gap: 6 }} onClick={() => setModule(m.id)}>
            <m.icon size={14} />{m.label}
          </div>
        ))}
      </div>
      {module === "todo" && <ToDoModule {...props} />}
      {module === "objetivos" && <ObjetivosModule {...props} />}
      {module === "animo" && <AnimoModule {...props} />}
      {module === "habitos" && <HabitosModule {...props} />}
      {module === "rutinas" && <RutinasModule {...props} />}
    </div>
  );
}

function ToDoModule({ categories, setCategories, tasks, openNewTask, openEditTask, toggleTaskDone }) {
  const [list, setList] = useState("hoy");
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const listTasks = tasks.filter((t) => t.list === list);
  const todayTasks = tasks.filter((t) => t.list === "hoy");
  const donePct = todayTasks.length ? Math.round((todayTasks.filter((t) => t.status === "completada").length / todayTasks.length) * 100) : 0;

  function addCategory() {
    if (!newCatName.trim()) return;
    setCategories((c) => [...c, { id: Date.now(), name: newCatName.trim(), color: nextColor(c) }]);
    setNewCatName("");
    setCatModalOpen(false);
  }

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#A9877A", marginBottom: 6 }}>
          <span>Progreso de hoy</span><span>{donePct}%</span>
        </div>
        <div style={{ height: 8, background: "#F8EDEE", borderRadius: 999 }}>
          <div style={{ height: 8, width: `${donePct}%`, background: BROWN, borderRadius: 999, transition: "width .3s" }} />
        </div>
      </div>

      <div className="jf-scroll" style={{ display: "flex", gap: 8, marginBottom: 18, overflowX: "auto" }}>
        {TODO_LISTS.map((l) => (
          <div key={l.id} className={`jf-tab ${list === l.id ? "active" : ""}`} onClick={() => setList(l.id)}>{l.label}</div>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {listTasks.length === 0 && <EmptyHint text="No hay tareas en esta lista todavía." />}
        {listTasks.map((t) => {
          const cat = categories.find((c) => c.id === t.categoryId);
          return (
            <div key={t.id} className="jf-card" style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}>
              <div onClick={() => toggleTaskDone(t.id)} style={{ cursor: "pointer" }}>
                {t.status === "completada" ? <CheckCircle2 size={20} color="#A95F75" /> : <Circle size={20} color="#D89AAE" />}
              </div>
              <div onClick={() => openEditTask(t)} style={{ flex: 1, cursor: "pointer" }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: t.status === "completada" ? "#C9A9A9" : "#3A2A1E", textDecoration: t.status === "completada" ? "line-through" : "none" }}>{t.title}</div>
                <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center" }}>
                  {cat && <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: cat.color, color: BROWN }}>{cat.name}</span>}
                  {t.date && <span style={{ fontSize: 11, color: "#A9877A" }}>{t.date}{t.time ? ` · ${t.time}` : ""}</span>}
                </div>
              </div>
              <ChevronRight size={16} color="#D89AAE" onClick={() => openEditTask(t)} style={{ cursor: "pointer" }} />
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="jf-btn-primary" onClick={() => openNewTask(list)}><Plus size={16} />Nueva tarea</button>
        <button className="jf-btn-secondary" onClick={() => setCatModalOpen(true)}><Plus size={16} />Nueva categoría</button>
      </div>

      {catModalOpen && (
        <Modal title="Nueva categoría" onClose={() => setCatModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={newCatName} onChange={(e) => setNewCatName(e.target.value)} /></Field>
          <Field label="Color asignado">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: 8, background: nextColor(categories) }} />
              <span style={{ fontSize: 12, color: "#A9877A" }}>Se elige solo, para mantener la identidad visual</span>
            </div>
          </Field>
          <button className="jf-btn-primary" style={{ marginTop: 10 }} onClick={addCategory}><Plus size={16} />Crear</button>
        </Modal>
      )}
    </div>
  );
}

function ObjetivosModule({ goals, setGoals }) {
  const [type, setType] = useState("mensual");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const filtered = goals.filter((g) => g.type === type);
  const avg = filtered.length ? Math.round(filtered.reduce((a, g) => a + g.progress, 0) / filtered.length) : 0;

  function openNew() {
    setEditing({ id: null, name: "", desc: "", startDate: new Date().toISOString().slice(0, 10), targetDate: "", status: "en_progreso", progress: 0, type });
    setModalOpen(true);
  }
  function save() {
    if (!editing.name.trim()) return;
    if (editing.id) setGoals((g) => g.map((x) => (x.id === editing.id ? editing : x)));
    else setGoals((g) => [...g, { ...editing, id: Date.now() }]);
    setModalOpen(false);
  }
  function del() {
    setGoals((g) => g.filter((x) => x.id !== editing.id));
    setModalOpen(false);
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        <div className={`jf-tab ${type === "mensual" ? "active" : ""}`} onClick={() => setType("mensual")}>Mensuales</div>
        <div className={`jf-tab ${type === "anual" ? "active" : ""}`} onClick={() => setType("anual")}>Anuales</div>
      </div>

      <div className="jf-tile" style={{ marginBottom: 18, padding: "16px 18px" }}>
        <div style={{ fontSize: 12, color: "#A95F75", fontWeight: 600, marginBottom: 6 }}>Avance general {type === "mensual" ? "mensual" : "anual"}</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: BROWN }}>{avg}%</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {filtered.length === 0 && <EmptyHint text="Todavía no creaste objetivos acá." />}
        {filtered.map((g) => (
          <div key={g.id} className="jf-card" style={{ padding: "16px 18px", cursor: "pointer" }} onClick={() => { setEditing(g); setModalOpen(true); }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "#3A2A1E" }}>{g.name}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: BROWN }}>{g.progress}%</span>
            </div>
            <div style={{ height: 6, background: "#F8EDEE", borderRadius: 999 }}>
              <div style={{ height: 6, width: `${g.progress}%`, background: "#C97B93", borderRadius: 999 }} />
            </div>
          </div>
        ))}
      </div>

      <button className="jf-btn-primary" onClick={openNew}><Plus size={16} />Nuevo objetivo</button>

      {modalOpen && editing && (
        <Modal title={editing.id ? "Editar objetivo" : "Nuevo objetivo"} onClose={() => setModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label="Descripción (opcional)"><input className="jf-input" value={editing.desc} onChange={(e) => setEditing({ ...editing, desc: e.target.value })} /></Field>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Field label="Inicio"><input type="date" className="jf-input" value={editing.startDate} onChange={(e) => setEditing({ ...editing, startDate: e.target.value })} /></Field></div>
            <div style={{ flex: 1 }}><Field label="Objetivo (opcional)"><input type="date" className="jf-input" value={editing.targetDate} onChange={(e) => setEditing({ ...editing, targetDate: e.target.value })} /></Field></div>
          </div>
          <Field label={`Progreso: ${editing.progress}%`}>
            <input type="range" min="0" max="100" value={editing.progress} onChange={(e) => setEditing({ ...editing, progress: Number(e.target.value) })} style={{ width: "100%" }} />
          </Field>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button className="jf-btn-primary" onClick={save}><Plus size={16} />Guardar</button>
            {editing.id && <button className="jf-btn-danger" onClick={del}><Trash2 size={15} />Eliminar</button>}
          </div>
        </Modal>
      )}
    </div>
  );
}

function AnimoModule({ moodStates, setMoodStates, moodLog, setMoodLog }) {
  const [monthDate, setMonthDate] = useState(new Date());
  const [picking, setPicking] = useState(null); // dateKey being edited
  const [manageOpen, setManageOpen] = useState(false);
  const [newState, setNewState] = useState({ name: "", color: PINKS[0], emoji: "" });

  const cells = monthGrid(monthDate);
  const monthKeys = cells.filter(Boolean).map(dateKey);
  const counts = moodStates.map((s) => ({ ...s, count: monthKeys.filter((k) => moodLog[k] === s.id).length }));
  const totalRegistros = monthKeys.filter((k) => moodLog[k]).length;

  function addState() {
    if (!newState.name.trim()) return;
    setMoodStates((s) => [...s, { id: Date.now(), ...newState }]);
    setNewState({ name: "", color: PINKS[0], emoji: "" });
  }
  function removeState(id) {
    setMoodStates((s) => s.filter((x) => x.id !== id));
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <button onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))} style={{ background: "none", border: "none", cursor: "pointer", color: BROWN }}><ChevronLeft size={20} /></button>
        <span style={{ fontSize: 15, fontWeight: 700, color: BROWN, textTransform: "capitalize" }}>{monthDate.toLocaleDateString("es-UY", { month: "long", year: "numeric" })}</span>
        <button onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))} style={{ background: "none", border: "none", cursor: "pointer", color: BROWN }}><ChevronRight size={20} /></button>
      </div>

      <div className="jf-card" style={{ padding: 16, marginBottom: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginBottom: 6 }}>
          {WEEKDAYS.map((w) => <div key={w} style={{ textAlign: "center", fontSize: 11, color: "#A9877A", fontWeight: 600 }}>{w}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6 }}>
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const k = dateKey(d);
            const state = moodStates.find((s) => s.id === moodLog[k]);
            return (
              <div key={i} onClick={() => setPicking(k)} style={{ aspectRatio: "1", borderRadius: 10, background: state ? state.color : "#F8EDEE", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 12, fontWeight: 600, color: state ? BROWN : "#C9A9A9" }}>
                {state ? state.emoji || d.getDate() : d.getDate()}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 18 }}>
        {counts.map((s) => (
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6, background: s.color, padding: "6px 12px", borderRadius: 999 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>{s.emoji} {s.name}: {s.count}</span>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12, color: "#A9877A", marginBottom: 18 }}>{totalRegistros} registros este mes</p>

      <button className="jf-btn-secondary" onClick={() => setManageOpen(true)}><Plus size={16} />Gestionar estados</button>

      {picking && (
        <Modal title="Registrar ánimo" onClose={() => setPicking(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {moodStates.map((s) => (
              <div key={s.id} onClick={() => { setMoodLog({ ...moodLog, [picking]: s.id }); setPicking(null); }} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 12, background: s.color, cursor: "pointer" }}>
                <span style={{ fontSize: 15 }}>{s.emoji}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: BROWN }}>{s.name}</span>
              </div>
            ))}
            {moodStates.length === 0 && <EmptyHint text="Primero creá un estado en 'Gestionar estados'." />}
          </div>
        </Modal>
      )}

      {manageOpen && (
        <Modal title="Estados de ánimo" onClose={() => setManageOpen(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
            {moodStates.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 12, background: s.color }}>
                <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: BROWN }}>{s.emoji} {s.name}</span>
                <Trash2 size={15} color={BROWN} style={{ cursor: "pointer" }} onClick={() => removeState(s.id)} />
              </div>
            ))}
          </div>
          <Field label="Nombre"><input className="jf-input" value={newState.name} onChange={(e) => setNewState({ ...newState, name: e.target.value })} /></Field>
          <Field label="Emoji (opcional)"><input className="jf-input" value={newState.emoji} onChange={(e) => setNewState({ ...newState, emoji: e.target.value })} placeholder="🙂" /></Field>
          <Field label="Color"><ColorPicker value={newState.color} onChange={(c) => setNewState({ ...newState, color: c })} /></Field>
          <button className="jf-btn-primary" style={{ marginTop: 6 }} onClick={addState}><Plus size={16} />Agregar estado</button>
        </Modal>
      )}
    </div>
  );
}

function Heatmap({ logs, color }) {
  const days = heatmapDays(12);
  return (
    <div style={{ display: "grid", gridTemplateRows: "repeat(7,1fr)", gridAutoFlow: "column", gap: 3, overflowX: "auto", padding: "4px 0" }}>
      {days.map((d) => {
        const on = logs[dateKey(d)];
        return <div key={dateKey(d)} title={dateKey(d)} style={{ width: 12, height: 12, borderRadius: 3, background: on ? color : "#F2EFEA" }} />;
      })}
    </div>
  );
}

function HabitosModule({ habits, setHabits, habitLogs, setHabitLogs }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  function openNew() {
    setEditing({ id: null, name: "", color: PINKS[3], desc: "", frequency: "diario" });
    setModalOpen(true);
  }
  function save() {
    if (!editing.name.trim()) return;
    if (editing.id) setHabits((h) => h.map((x) => (x.id === editing.id ? editing : x)));
    else setHabits((h) => [...h, { ...editing, id: Date.now() }]);
    setModalOpen(false);
  }
  function del() {
    setHabits((h) => h.filter((x) => x.id !== editing.id));
    setModalOpen(false);
  }
  function toggleToday(habitId) {
    const k = todayKey();
    setHabitLogs((logs) => {
      const cur = logs[habitId] || {};
      return { ...logs, [habitId]: { ...cur, [k]: !cur[k] } };
    });
  }

  return (
    <div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 20 }}>
        {habits.length === 0 && <EmptyHint text="Todavía no creaste hábitos." />}
        {habits.map((h) => {
          const logs = habitLogs[h.id] || {};
          const doneToday = !!logs[todayKey()];
          return (
            <div key={h.id} className="jf-card" style={{ padding: "16px 18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => { setEditing(h); setModalOpen(true); }}>
                  <div style={{ width: 10, height: 10, borderRadius: 4, background: h.color }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#3A2A1E" }}>{h.name}</span>
                </div>
                <button onClick={() => toggleToday(h.id)} style={{ background: doneToday ? h.color : "#F8EDEE", border: "none", borderRadius: 10, padding: "6px 12px", fontSize: 12, fontWeight: 600, color: BROWN, cursor: "pointer" }}>
                  {doneToday ? "Hecho hoy" : "Marcar hoy"}
                </button>
              </div>
              <Heatmap logs={logs} color={h.color} />
              <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
                <MiniStat label="Racha actual" value={currentStreak(logs)} />
                <MiniStat label="Racha máx" value={maxStreak(logs)} />
                <MiniStat label="Semana" value={`${completionPct(logs, 7)}%`} />
                <MiniStat label="Mes" value={`${completionPct(logs, 30)}%`} />
              </div>
            </div>
          );
        })}
      </div>
      <button className="jf-btn-primary" onClick={openNew}><Plus size={16} />Nuevo hábito</button>

      {modalOpen && editing && (
        <Modal title={editing.id ? "Editar hábito" : "Nuevo hábito"} onClose={() => setModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label="Descripción (opcional)"><input className="jf-input" value={editing.desc} onChange={(e) => setEditing({ ...editing, desc: e.target.value })} /></Field>
          <Field label="Frecuencia">
            <select className="jf-input" value={editing.frequency} onChange={(e) => setEditing({ ...editing, frequency: e.target.value })}>
              {FREQ_OPTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </Field>
          <Field label="Color"><ColorPicker value={editing.color} onChange={(c) => setEditing({ ...editing, color: c })} /></Field>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button className="jf-btn-primary" onClick={save}><Plus size={16} />Guardar</button>
            {editing.id && <button className="jf-btn-danger" onClick={del}><Trash2 size={15} />Eliminar</button>}
          </div>
        </Modal>
      )}
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 15, fontWeight: 700, color: BROWN }}>{value}</div>
      <div style={{ fontSize: 10, color: "#A9877A", fontWeight: 600 }}>{label}</div>
    </div>
  );
}

function RutinasModule({ routines, setRoutines, routineProgress, setRoutineProgress }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [newStepName, setNewStepName] = useState("");

  function openNew() {
    setEditing({ id: null, name: "", desc: "", color: PINKS[4], time: "", frequency: "diario", steps: [] });
    setModalOpen(true);
  }
  function save() {
    if (!editing.name.trim()) return;
    if (editing.id) setRoutines((r) => r.map((x) => (x.id === editing.id ? editing : x)));
    else setRoutines((r) => [...r, { ...editing, id: Date.now() }]);
    setModalOpen(false);
  }
  function del() {
    setRoutines((r) => r.filter((x) => x.id !== editing.id));
    setModalOpen(false);
  }
  function addStep() {
    if (!newStepName.trim()) return;
    setEditing({ ...editing, steps: [...editing.steps, { id: Date.now(), name: newStepName.trim() }] });
    setNewStepName("");
  }
  function removeStep(id) {
    setEditing({ ...editing, steps: editing.steps.filter((s) => s.id !== id) });
  }
  function toggleStep(routineId, stepId) {
    const k = todayKey();
    setRoutineProgress((rp) => {
      const routineDays = rp[routineId] || {};
      const dayProg = routineDays[k] || {};
      return { ...rp, [routineId]: { ...routineDays, [k]: { ...dayProg, [stepId]: !dayProg[stepId] } } };
    });
  }

  return (
    <div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 20 }}>
        {routines.length === 0 && <EmptyHint text="Todavía no creaste rutinas." />}
        {routines.map((r) => {
          const todayProg = (routineProgress[r.id] || {})[todayKey()] || {};
          const doneCount = r.steps.filter((s) => todayProg[s.id]).length;
          const pct = r.steps.length ? Math.round((doneCount / r.steps.length) * 100) : 0;
          const complete = r.steps.length > 0 && doneCount === r.steps.length;
          const flatLogs = {};
          Object.keys(routineProgress[r.id] || {}).forEach((day) => {
            const dayProg = routineProgress[r.id][day];
            if (r.steps.length && r.steps.every((s) => dayProg[s.id])) flatLogs[day] = true;
          });
          return (
            <div key={r.id} className="jf-card" style={{ padding: "16px 18px", background: complete ? "#F2D9DF" : "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => { setEditing(r); setModalOpen(true); }}>
                  <div style={{ width: 10, height: 10, borderRadius: 4, background: r.color }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#3A2A1E" }}>{r.name}</span>
                  {r.time && <span style={{ fontSize: 12, color: "#A9877A" }}>{r.time}</span>}
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: BROWN }}>{pct}%</span>
              </div>
              <div style={{ height: 6, background: "#F8EDEE", borderRadius: 999, marginBottom: 12 }}>
                <div style={{ height: 6, width: `${pct}%`, background: r.color, borderRadius: 999 }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
                {r.steps.map((s) => (
                  <div key={s.id} onClick={() => toggleStep(r.id, s.id)} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    {todayProg[s.id] ? <CheckCircle2 size={16} color="#A95F75" /> : <Circle size={16} color="#D89AAE" />}
                    <span style={{ fontSize: 13, color: todayProg[s.id] ? "#C9A9A9" : "#3A2A1E", textDecoration: todayProg[s.id] ? "line-through" : "none" }}>{s.name}</span>
                  </div>
                ))}
              </div>
              <Heatmap logs={flatLogs} color={r.color} />
              <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
                <MiniStat label="Racha actual" value={currentStreak(flatLogs)} />
                <MiniStat label="Racha máx" value={maxStreak(flatLogs)} />
                <MiniStat label="Semana" value={`${completionPct(flatLogs, 7)}%`} />
                <MiniStat label="Mes" value={`${completionPct(flatLogs, 30)}%`} />
              </div>
            </div>
          );
        })}
      </div>
      <button className="jf-btn-primary" onClick={openNew}><Plus size={16} />Nueva rutina</button>

      {modalOpen && editing && (
        <Modal title={editing.id ? "Editar rutina" : "Nueva rutina"} onClose={() => setModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label="Descripción (opcional)"><input className="jf-input" value={editing.desc} onChange={(e) => setEditing({ ...editing, desc: e.target.value })} /></Field>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Field label="Hora (opcional)"><input type="time" className="jf-input" value={editing.time} onChange={(e) => setEditing({ ...editing, time: e.target.value })} /></Field></div>
            <div style={{ flex: 1 }}>
              <Field label="Frecuencia">
                <select className="jf-input" value={editing.frequency} onChange={(e) => setEditing({ ...editing, frequency: e.target.value })}>
                  {FREQ_OPTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </Field>
            </div>
          </div>
          <Field label="Color"><ColorPicker value={editing.color} onChange={(c) => setEditing({ ...editing, color: c })} /></Field>
          <Field label="Pasos">
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
              {editing.steps.map((s) => (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "#F8EDEE", borderRadius: 10, padding: "8px 10px" }}>
                  <span style={{ flex: 1, fontSize: 13, color: BROWN }}>{s.name}</span>
                  <Trash2 size={14} color={BROWN} style={{ cursor: "pointer" }} onClick={() => removeStep(s.id)} />
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="jf-input" placeholder="Nuevo paso" value={newStepName} onChange={(e) => setNewStepName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addStep()} />
              <button className="jf-btn-secondary" onClick={addStep} style={{ padding: "10px 14px" }}><Plus size={16} /></button>
            </div>
          </Field>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button className="jf-btn-primary" onClick={save}><Plus size={16} />Guardar</button>
            {editing.id && <button className="jf-btn-danger" onClick={del}><Trash2 size={15} />Eliminar</button>}
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ============ FINANZAS ============ */

const FINANZAS_MODULES = [
  { id: "resumen", label: "Resumen", icon: Scale },
  { id: "ingresos", label: "Ingresos", icon: ArrowUpRight },
  { id: "gastos", label: "Gastos", icon: ArrowDownRight },
  { id: "presupuesto", label: "Presupuesto", icon: PiggyBank },
  { id: "estadisticas", label: "Estadísticas", icon: Wallet },
];

function FinanzasSection(props) {
  const [module, setModule] = useState("resumen");
  const [monthDate, setMonthDate] = useState(new Date());

  const monthIncomes = props.incomes.filter((i) => monthKeyOf(i.date) === monthKeyOfDate(monthDate));
  const monthExpenses = props.expenses.filter((e) => monthKeyOf(e.date) === monthKeyOfDate(monthDate));

  const monthNav = (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
      <button onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))} style={{ background: "none", border: "none", cursor: "pointer", color: BROWN }}><ChevronLeft size={20} /></button>
      <span style={{ fontSize: 15, fontWeight: 700, color: BROWN }}>{monthLabel(monthDate)}</span>
      <button onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))} style={{ background: "none", border: "none", cursor: "pointer", color: BROWN }}><ChevronRight size={20} /></button>
    </div>
  );

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: BROWN, margin: "0 0 16px" }}>Finanzas</h1>
      <div className="jf-scroll" style={{ display: "flex", gap: 8, marginBottom: 20, overflowX: "auto" }}>
        {FINANZAS_MODULES.map((m) => (
          <div key={m.id} className={`jf-tab ${module === m.id ? "active" : ""}`} style={{ display: "flex", alignItems: "center", gap: 6 }} onClick={() => setModule(m.id)}>
            <m.icon size={14} />{m.label}
          </div>
        ))}
      </div>

      {module === "resumen" && (
        <div>
          {monthNav}
          <ResumenTab monthIncomes={monthIncomes} monthExpenses={monthExpenses} allIncomes={props.incomes} allExpenses={props.expenses} />
        </div>
      )}
      {module === "ingresos" && (
        <div>
          {monthNav}
          <MovementsTab
            items={monthIncomes} allItems={props.incomes} setItems={props.setIncomes}
            categories={props.incomeCategories} setCategories={props.setIncomeCategories}
            monthDate={monthDate} label="ingreso" label2="Ingreso"
          />
        </div>
      )}
      {module === "gastos" && (
        <div>
          {monthNav}
          <MovementsTab
            items={monthExpenses} allItems={props.expenses} setItems={props.setExpenses}
            categories={props.expenseCategories} setCategories={props.setExpenseCategories}
            monthDate={monthDate} label="gasto" label2="Gasto"
          />
        </div>
      )}
      {module === "presupuesto" && (
        <PresupuestoTab expenseCategories={props.expenseCategories} monthExpenses={monthExpenses} budgets={props.budgets} setBudgets={props.setBudgets} monthNav={monthNav} />
      )}
      {module === "estadisticas" && (
        <div>
          {monthNav}
          <EstadisticasTab
            monthIncomes={monthIncomes} monthExpenses={monthExpenses}
            incomeCategories={props.incomeCategories} expenseCategories={props.expenseCategories}
            allIncomes={props.incomes} allExpenses={props.expenses} monthDate={monthDate}
          />
        </div>
      )}
    </div>
  );
}

function ResumenTab({ monthIncomes, monthExpenses, allIncomes, allExpenses }) {
  const totalIncome = monthIncomes.reduce((a, i) => a + Number(i.amount || 0), 0);
  const totalExpense = monthExpenses.reduce((a, i) => a + Number(i.amount || 0), 0);
  const balance = totalIncome - totalExpense;
  const totalAhorrado = allIncomes.reduce((a, i) => a + Number(i.amount || 0), 0) - allExpenses.reduce((a, i) => a + Number(i.amount || 0), 0);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
      <StatCard label="Ingresos del mes" value={formatMoney(totalIncome)} />
      <StatCard label="Gastos del mes" value={formatMoney(totalExpense)} />
      <StatCard label="Total ahorrado" value={formatMoney(totalAhorrado)} />
      <StatCard label="Balance del mes" value={formatMoney(balance)} />
    </div>
  );
}

function MovementsTab({ items, setItems, categories, setCategories, monthDate, label, label2 }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const total = items.reduce((a, i) => a + Number(i.amount || 0), 0);
  const sorted = [...items].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  function openNew() {
    setEditing({ id: null, date: new Date().toISOString().slice(0, 10), concept: "", categoryId: categories[0]?.id || null, amount: "", notes: "" });
    setModalOpen(true);
  }
  function save() {
    if (!editing.concept.trim() || !editing.amount) return;
    if (editing.id) setItems((arr) => arr.map((x) => (x.id === editing.id ? editing : x)));
    else setItems((arr) => [...arr, { ...editing, id: Date.now() }]);
    setModalOpen(false);
  }
  function del() {
    setItems((arr) => arr.filter((x) => x.id !== editing.id));
    setModalOpen(false);
  }
  function duplicate() {
    setItems((arr) => [...arr, { ...editing, id: Date.now() }]);
    setModalOpen(false);
  }
  function addCategory() {
    if (!newCatName.trim()) return;
    setCategories((c) => [...c, { id: Date.now(), name: newCatName.trim(), color: nextColor(c) }]);
    setNewCatName("");
    setCatModalOpen(false);
  }

  return (
    <div>
      <div className="jf-tile" style={{ padding: "16px 18px", marginBottom: 18 }}>
        <div style={{ fontSize: 12, color: "#A95F75", fontWeight: 600, marginBottom: 6 }}>Total de {label}s este mes</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: BROWN }}>{formatMoney(total)}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {sorted.length === 0 && <EmptyHint text={`Todavía no registraste ningún ${label} este mes.`} />}
        {sorted.map((it) => {
          const cat = categories.find((c) => c.id === it.categoryId);
          return (
            <div key={it.id} className="jf-card" style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", cursor: "pointer" }} onClick={() => { setEditing(it); setModalOpen(true); }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#3A2A1E" }}>{it.concept}</div>
                <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center" }}>
                  {cat && <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: cat.color, color: BROWN }}>{cat.name}</span>}
                  <span style={{ fontSize: 11, color: "#A9877A" }}>{it.date}</span>
                </div>
              </div>
              <span style={{ fontSize: 15, fontWeight: 700, color: BROWN }}>{formatMoney(it.amount)}</span>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="jf-btn-primary" onClick={openNew}><Plus size={16} />Nuevo {label}</button>
        <button className="jf-btn-secondary" onClick={() => setCatModalOpen(true)}><Plus size={16} />Nueva categoría</button>
      </div>

      {modalOpen && editing && (
        <Modal title={editing.id ? `Editar ${label}` : `Nuevo ${label}`} onClose={() => setModalOpen(false)}>
          <Field label="Concepto"><input className="jf-input" autoFocus value={editing.concept} onChange={(e) => setEditing({ ...editing, concept: e.target.value })} /></Field>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Field label="Fecha"><input type="date" className="jf-input" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} /></Field></div>
            <div style={{ flex: 1 }}><Field label="Monto"><input type="number" className="jf-input" value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} /></Field></div>
          </div>
          <Field label="Categoría">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {categories.map((c) => (
                <div key={c.id} onClick={() => setEditing({ ...editing, categoryId: c.id })} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: c.color, cursor: "pointer", border: editing.categoryId === c.id ? `2px solid ${BROWN}` : "2px solid transparent" }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>{c.name}</span>
                </div>
              ))}
              {categories.length === 0 && <span style={{ fontSize: 12, color: "#C9A9A9" }}>Creá una categoría primero</span>}
            </div>
          </Field>
          <Field label="Notas (opcional)"><input className="jf-input" value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></Field>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button className="jf-btn-primary" onClick={save}><Plus size={16} />Guardar</button>
            {editing.id && <button className="jf-btn-secondary" onClick={duplicate}><Copy size={16} />Duplicar</button>}
            {editing.id && <button className="jf-btn-danger" onClick={del}><Trash2 size={15} />Eliminar</button>}
          </div>
        </Modal>
      )}

      {catModalOpen && (
        <Modal title={`Nueva categoría de ${label}`} onClose={() => setCatModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={newCatName} onChange={(e) => setNewCatName(e.target.value)} /></Field>
          <Field label="Color asignado">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: 8, background: nextColor(categories) }} />
              <span style={{ fontSize: 12, color: "#A9877A" }}>Se elige solo, para mantener la identidad visual</span>
            </div>
          </Field>
          <button className="jf-btn-primary" style={{ marginTop: 10 }} onClick={addCategory}><Plus size={16} />Crear</button>
        </Modal>
      )}
    </div>
  );
}

function PresupuestoTab({ expenseCategories, monthExpenses, budgets, setBudgets, monthNav }) {
  function plannedFor(catId) {
    return budgets.find((b) => b.categoryId === catId)?.planned || 0;
  }
  function setPlanned(catId, value) {
    setBudgets((b) => {
      const exists = b.find((x) => x.categoryId === catId);
      if (exists) return b.map((x) => (x.categoryId === catId ? { ...x, planned: value } : x));
      return [...b, { id: Date.now(), categoryId: catId, planned: value }];
    });
  }
  return (
    <div>
      {monthNav}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {expenseCategories.length === 0 && <EmptyHint text="Creá categorías de gasto primero, en la pestaña Gastos." />}
        {expenseCategories.map((c) => {
          const spent = monthExpenses.filter((e) => e.categoryId === c.id).reduce((a, e) => a + Number(e.amount || 0), 0);
          const planned = Number(plannedFor(c.id));
          const pct = planned > 0 ? Math.min(100, Math.round((spent / planned) * 100)) : 0;
          const diff = planned - spent;
          return (
            <div key={c.id} className="jf-card" style={{ padding: "16px 18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: c.color, color: BROWN }}>{c.name}</span>
                <input type="number" className="jf-input" style={{ width: 110, textAlign: "right" }} placeholder="Planificado" value={plannedFor(c.id) || ""} onChange={(e) => setPlanned(c.id, e.target.value)} />
              </div>
              <div style={{ height: 6, background: "#F8EDEE", borderRadius: 999, marginBottom: 8 }}>
                <div style={{ height: 6, width: `${pct}%`, background: pct >= 100 ? "#A95F75" : "#C97B93", borderRadius: 999 }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#A9877A" }}>
                <span>Gastado: {formatMoney(spent)}</span>
                <span>Diferencia: {formatMoney(diff)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BarRow({ label, value, max, color }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
        <span style={{ color: "#3A2A1E", fontWeight: 500 }}>{label}</span>
        <span style={{ color: "#A9877A" }}>{formatMoney(value)}</span>
      </div>
      <div style={{ height: 8, background: "#F8EDEE", borderRadius: 999 }}>
        <div style={{ height: 8, width: `${pct}%`, background: color, borderRadius: 999 }} />
      </div>
    </div>
  );
}

function EstadisticasTab({ monthIncomes, monthExpenses, incomeCategories, expenseCategories, allIncomes, allExpenses, monthDate }) {
  const totalIncome = monthIncomes.reduce((a, i) => a + Number(i.amount || 0), 0);
  const totalExpense = monthExpenses.reduce((a, i) => a + Number(i.amount || 0), 0);
  const maxIE = Math.max(totalIncome, totalExpense, 1);

  const expenseByCat = expenseCategories.map((c) => ({ ...c, total: monthExpenses.filter((e) => e.categoryId === c.id).reduce((a, e) => a + Number(e.amount || 0), 0) }));
  const maxExpenseCat = Math.max(...expenseByCat.map((c) => c.total), 1);

  const incomeByCat = incomeCategories.map((c) => ({ ...c, total: monthIncomes.filter((i) => i.categoryId === c.id).reduce((a, i) => a + Number(i.amount || 0), 0) }));
  const maxIncomeCat = Math.max(...incomeByCat.map((c) => c.total), 1);

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(monthDate.getFullYear(), monthDate.getMonth() - i, 1);
    const key = monthKeyOfDate(d);
    const inc = allIncomes.filter((x) => monthKeyOf(x.date) === key).reduce((a, x) => a + Number(x.amount || 0), 0);
    const exp = allExpenses.filter((x) => monthKeyOf(x.date) === key).reduce((a, x) => a + Number(x.amount || 0), 0);
    months.push({ label: d.toLocaleDateString("es-UY", { month: "short" }), net: inc - exp });
  }
  const maxNet = Math.max(...months.map((m) => Math.abs(m.net)), 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 12px" }}>Ingresos vs gastos</h2>
        <div className="jf-card" style={{ padding: "16px 18px" }}>
          <BarRow label="Ingresos" value={totalIncome} max={maxIE} color="#C97B93" />
          <BarRow label="Gastos" value={totalExpense} max={maxIE} color={BROWN_LIGHT} />
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 12px" }}>Distribución de gastos</h2>
        <div className="jf-card" style={{ padding: "16px 18px" }}>
          {expenseByCat.length === 0 && <EmptyHint text="Sin categorías de gasto todavía." />}
          {expenseByCat.map((c) => <BarRow key={c.id} label={c.name} value={c.total} max={maxExpenseCat} color={c.color === "#F8EDEE" ? "#E8BCC8" : c.color} />)}
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 12px" }}>Distribución de ingresos</h2>
        <div className="jf-card" style={{ padding: "16px 18px" }}>
          {incomeByCat.length === 0 && <EmptyHint text="Sin categorías de ingreso todavía." />}
          {incomeByCat.map((c) => <BarRow key={c.id} label={c.name} value={c.total} max={maxIncomeCat} color={c.color === "#F8EDEE" ? "#E8BCC8" : c.color} />)}
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: BROWN, margin: "0 0 12px" }}>Evolución del ahorro</h2>
        <div className="jf-card" style={{ padding: "16px 18px", display: "flex", alignItems: "flex-end", gap: 10, height: 140 }}>
          {months.map((m) => (
            <div key={m.label} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div style={{ width: "100%", maxWidth: 28, height: `${Math.max(6, Math.round((Math.abs(m.net) / maxNet) * 90))}px`, background: m.net >= 0 ? "#C97B93" : "#E8BCC8", borderRadius: 6 }} />
              <span style={{ fontSize: 10, color: "#A9877A", textTransform: "capitalize" }}>{m.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============ WISHLIST ============ */

const WISHLIST_MODULES = [
  { id: "resumen", label: "Resumen", icon: Scale },
  { id: "colecciones", label: "Colecciones", icon: Layers },
  { id: "productos", label: "Productos", icon: Package },
  { id: "historial", label: "Historial", icon: History },
];

const PRIORITIES = [
  { id: "baja", label: "Baja" },
  { id: "media", label: "Media" },
  { id: "alta", label: "Alta" },
];

function WishlistSection({ collections, setCollections, productCategories, setProductCategories, products, setProducts }) {
  const [module, setModule] = useState("resumen");
  const [selectedCollection, setSelectedCollection] = useState(null);

  const pending = products.filter((p) => p.status === "pendiente");
  const bought = products.filter((p) => p.status === "comprado");
  const pendingValue = pending.reduce((a, p) => a + Number(p.price || 0), 0);
  const totalInvested = bought.reduce((a, p) => a + Number(p.price || 0), 0);

  function goToCollection(id) {
    setSelectedCollection(id);
    setModule("productos");
  }

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: BROWN, margin: "0 0 16px" }}>Wishlist</h1>
      <div className="jf-scroll" style={{ display: "flex", gap: 8, marginBottom: 20, overflowX: "auto" }}>
        {WISHLIST_MODULES.map((m) => (
          <div key={m.id} className={`jf-tab ${module === m.id ? "active" : ""}`} style={{ display: "flex", alignItems: "center", gap: 6 }} onClick={() => setModule(m.id)}>
            <m.icon size={14} />{m.label}
          </div>
        ))}
      </div>

      {module === "resumen" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
          <StatCard label="Productos pendientes" value={pending.length} />
          <StatCard label="Productos comprados" value={bought.length} />
          <StatCard label="Valor estimado pendiente" value={formatMoney(pendingValue)} />
          <StatCard label="Total invertido" value={formatMoney(totalInvested)} />
        </div>
      )}

      {module === "colecciones" && (
        <ColeccionesTab collections={collections} setCollections={setCollections} products={products} onOpen={goToCollection} />
      )}

      {module === "productos" && (
        <ProductosTab
          collections={collections} selectedCollection={selectedCollection} setSelectedCollection={setSelectedCollection}
          productCategories={productCategories} setProductCategories={setProductCategories}
          products={products} setProducts={setProducts}
        />
      )}

      {module === "historial" && <HistorialTab products={bought} collections={collections} productCategories={productCategories} />}
    </div>
  );
}

function ColeccionesTab({ collections, setCollections, products, onOpen }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  function openNew() {
    setEditing({ id: null, name: "", icon: "", desc: "" });
    setModalOpen(true);
  }
  function save() {
    if (!editing.name.trim()) return;
    if (editing.id) setCollections((c) => c.map((x) => (x.id === editing.id ? editing : x)));
    else setCollections((c) => [...c, { ...editing, id: Date.now() }]);
    setModalOpen(false);
  }
  function del() {
    setCollections((c) => c.filter((x) => x.id !== editing.id));
    setModalOpen(false);
  }
  function duplicate() {
    setCollections((c) => [...c, { ...editing, id: Date.now(), name: editing.name + " (copia)" }]);
    setModalOpen(false);
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 20 }}>
        {collections.length === 0 && <EmptyHint text="Todavía no creaste ninguna colección." />}
        {collections.map((c) => {
          const count = products.filter((p) => p.collectionId === c.id).length;
          return (
            <div key={c.id} className="jf-card" style={{ padding: "18px", cursor: "pointer" }} onClick={() => onOpen(c.id)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ fontSize: 22, marginBottom: 8 }}>{c.icon || "🎁"}</div>
                <ChevronRight
                  size={15}
                  color="#D89AAE"
                  style={{ cursor: "pointer" }}
                  onClick={(e) => { e.stopPropagation(); setEditing(c); setModalOpen(true); }}
                />
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: BROWN, marginBottom: 4 }}>{c.name}</div>
              {c.desc && <div style={{ fontSize: 12, color: "#A9877A", marginBottom: 6 }}>{c.desc}</div>}
              <div style={{ fontSize: 11, color: "#C97B93", fontWeight: 600 }}>{count} producto{count !== 1 ? "s" : ""}</div>
            </div>
          );
        })}
      </div>
      <button className="jf-btn-primary" onClick={openNew}><Plus size={16} />Nueva colección</button>

      {modalOpen && editing && (
        <Modal title={editing.id ? "Editar colección" : "Nueva colección"} onClose={() => setModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label="Ícono (opcional, un emoji)"><input className="jf-input" value={editing.icon} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} placeholder="🎁" /></Field>
          <Field label="Descripción (opcional)"><input className="jf-input" value={editing.desc} onChange={(e) => setEditing({ ...editing, desc: e.target.value })} /></Field>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button className="jf-btn-primary" onClick={save}><Plus size={16} />Guardar</button>
            {editing.id && <button className="jf-btn-secondary" onClick={duplicate}><Copy size={16} />Duplicar</button>}
            {editing.id && <button className="jf-btn-danger" onClick={del}><Trash2 size={15} />Eliminar</button>}
          </div>
        </Modal>
      )}
    </div>
  );
}

function ProductosTab({ collections, selectedCollection, setSelectedCollection, productCategories, setProductCategories, products, setProducts }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const activeCollection = collections.find((c) => c.id === selectedCollection) || collections[0];
  const collectionId = activeCollection?.id;
  const cats = productCategories.filter((c) => c.collectionId === collectionId);
  const items = products.filter((p) => p.collectionId === collectionId && p.status === "pendiente");

  function openNew() {
    setEditing({ id: null, name: "", collectionId, categoryId: cats[0]?.id || null, price: "", priority: "media", image: "", link: "", notes: "", status: "pendiente" });
    setModalOpen(true);
  }
  function save() {
    if (!editing.name.trim()) return;
    if (editing.id) setProducts((p) => p.map((x) => (x.id === editing.id ? editing : x)));
    else setProducts((p) => [...p, { ...editing, id: Date.now() }]);
    setModalOpen(false);
  }
  function del() {
    setProducts((p) => p.filter((x) => x.id !== editing.id));
    setModalOpen(false);
  }
  function duplicate() {
    setProducts((p) => [...p, { ...editing, id: Date.now(), name: editing.name + " (copia)" }]);
    setModalOpen(false);
  }
  function markBought(id) {
    setProducts((p) => p.map((x) => (x.id === id ? { ...x, status: "comprado", purchasedAt: todayKey() } : x)));
  }
  function addCategory() {
    if (!newCatName.trim() || !collectionId) return;
    setProductCategories((c) => [...c, { id: Date.now(), collectionId, name: newCatName.trim(), color: nextColor(cats) }]);
    setNewCatName("");
    setCatModalOpen(false);
  }

  if (collections.length === 0) {
    return <EmptyHint text="Primero creá una colección en la pestaña Colecciones." />;
  }

  return (
    <div>
      <Field label="Colección">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {collections.map((c) => (
            <div key={c.id} className={`jf-tab ${collectionId === c.id ? "active" : ""}`} onClick={() => setSelectedCollection(c.id)}>{c.icon} {c.name}</div>
          ))}
        </div>
      </Field>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "16px 0 20px" }}>
        {items.length === 0 && <EmptyHint text="Sin productos pendientes en esta colección." />}
        {items.map((p) => {
          const cat = productCategories.find((c) => c.id === p.categoryId);
          return (
            <div key={p.id} className="jf-card" style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "#F8EDEE", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" }}>
                {p.image ? <img src={p.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageOff size={18} color="#D89AAE" />}
              </div>
              <div onClick={() => { setEditing(p); setModalOpen(true); }} style={{ flex: 1, cursor: "pointer" }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#3A2A1E" }}>{p.name}</div>
                <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center", flexWrap: "wrap" }}>
                  {cat && <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: cat.color, color: BROWN }}>{cat.name}</span>}
                  {p.price && <span style={{ fontSize: 11, color: "#A9877A" }}>{formatMoney(p.price)}</span>}
                  {p.priority && <span style={{ fontSize: 11, color: "#C97B93", display: "flex", alignItems: "center", gap: 2 }}><Star size={11} />{PRIORITIES.find((x) => x.id === p.priority)?.label}</span>}
                  {p.link && <Link2 size={11} color="#C97B93" />}
                </div>
              </div>
              <button className="jf-btn-secondary" style={{ padding: "8px 12px", fontSize: 12 }} onClick={() => markBought(p.id)}>Comprado</button>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="jf-btn-primary" onClick={openNew}><Plus size={16} />Nuevo producto</button>
        <button className="jf-btn-secondary" onClick={() => setCatModalOpen(true)}><Plus size={16} />Nueva categoría</button>
      </div>

      {modalOpen && editing && (
        <Modal title={editing.id ? "Editar producto" : "Nuevo producto"} onClose={() => setModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label="Categoría">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {cats.map((c) => (
                <div key={c.id} onClick={() => setEditing({ ...editing, categoryId: c.id })} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: c.color, cursor: "pointer", border: editing.categoryId === c.id ? `2px solid ${BROWN}` : "2px solid transparent" }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: BROWN }}>{c.name}</span>
                </div>
              ))}
              {cats.length === 0 && <span style={{ fontSize: 12, color: "#C9A9A9" }}>Creá una categoría primero</span>}
            </div>
          </Field>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Field label="Precio estimado (opcional)"><input type="number" className="jf-input" value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} /></Field></div>
            <div style={{ flex: 1 }}>
              <Field label="Prioridad (opcional)">
                <select className="jf-input" value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value })}>
                  {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </Field>
            </div>
          </div>
          <Field label="Imagen (opcional, URL)"><input className="jf-input" value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })} placeholder="https://..." /></Field>
          <Field label="Enlace (opcional)"><input className="jf-input" value={editing.link} onChange={(e) => setEditing({ ...editing, link: e.target.value })} placeholder="https://..." /></Field>
          <Field label="Notas (opcional)"><input className="jf-input" value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></Field>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button className="jf-btn-primary" onClick={save}><Plus size={16} />Guardar</button>
            {editing.id && <button className="jf-btn-secondary" onClick={duplicate}><Copy size={16} />Duplicar</button>}
            {editing.id && <button className="jf-btn-danger" onClick={del}><Trash2 size={15} />Eliminar</button>}
          </div>
        </Modal>
      )}

      {catModalOpen && (
        <Modal title="Nueva categoría" onClose={() => setCatModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={newCatName} onChange={(e) => setNewCatName(e.target.value)} /></Field>
          <Field label="Color asignado">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: 8, background: nextColor(cats) }} />
              <span style={{ fontSize: 12, color: "#A9877A" }}>Se elige solo, para mantener la identidad visual</span>
            </div>
          </Field>
          <button className="jf-btn-primary" style={{ marginTop: 10 }} onClick={addCategory}><Plus size={16} />Crear</button>
        </Modal>
      )}
    </div>
  );
}

function HistorialTab({ products, collections, productCategories }) {
  const sorted = [...products].sort((a, b) => (b.purchasedAt || "").localeCompare(a.purchasedAt || ""));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {sorted.length === 0 && <EmptyHint text="Todavía no marcaste ningún producto como comprado." />}
      {sorted.map((p) => {
        const col = collections.find((c) => c.id === p.collectionId);
        const cat = productCategories.find((c) => c.id === p.categoryId);
        return (
          <div key={p.id} className="jf-card" style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "#F8EDEE", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" }}>
              {p.image ? <img src={p.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageOff size={18} color="#D89AAE" />}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#3A2A1E" }}>{p.name}</div>
              <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center", flexWrap: "wrap" }}>
                {col && <span style={{ fontSize: 11, color: "#A9877A" }}>{col.icon} {col.name}</span>}
                {cat && <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: cat.color, color: BROWN }}>{cat.name}</span>}
                {p.purchasedAt && <span style={{ fontSize: 11, color: "#A9877A" }}>{p.purchasedAt}</span>}
              </div>
            </div>
            {p.price && <span style={{ fontSize: 14, fontWeight: 700, color: BROWN }}>{formatMoney(p.price)}</span>}
          </div>
        );
      })}
    </div>
  );
}

/* ============ CONTENIDO ============ */

const CONTENIDO_MODULES = [
  { id: "calendario", label: "Calendario", icon: CalendarDays },
  { id: "pipeline", label: "Pipeline", icon: LayoutGrid },
];

function ContenidoSection({ contentCategories, setContentCategories, posts, openNewPost, openEditPost, pipelineColumns, setPipelineColumns, tasks, taskCategories, openEditTask }) {
  const [module, setModule] = useState("calendario");
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: BROWN, margin: "0 0 16px" }}>Calendario</h1>
      <div className="jf-scroll" style={{ display: "flex", gap: 8, marginBottom: 20, overflowX: "auto" }}>
        {CONTENIDO_MODULES.map((m) => (
          <div key={m.id} className={`jf-tab ${module === m.id ? "active" : ""}`} style={{ display: "flex", alignItems: "center", gap: 6 }} onClick={() => setModule(m.id)}>
            <m.icon size={14} />{m.label}
          </div>
        ))}
      </div>
      {module === "calendario" && (
        <CalendarioTab posts={posts} contentCategories={contentCategories} setContentCategories={setContentCategories} openNewPost={openNewPost} openEditPost={openEditPost} tasks={tasks} taskCategories={taskCategories} openEditTask={openEditTask} />
      )}
      {module === "pipeline" && (
        <PipelineTab posts={posts} contentCategories={contentCategories} openNewPost={openNewPost} openEditPost={openEditPost} pipelineColumns={pipelineColumns} setPipelineColumns={setPipelineColumns} />
      )}
    </div>
  );
}

function CalendarioTab({ posts, contentCategories, setContentCategories, openNewPost, openEditPost, tasks, taskCategories, openEditTask }) {
  const [monthDate, setMonthDate] = useState(new Date());
  const [dayPanel, setDayPanel] = useState(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatType, setNewCatType] = useState("contenido");

  const cells = monthGrid(monthDate);

  function addCategory() {
    if (!newCatName.trim()) return;
    setContentCategories((c) => [...c, { id: Date.now(), name: newCatName.trim(), color: nextColor(c), type: newCatType }]);
    setNewCatName("");
    setNewCatType("contenido");
    setCatModalOpen(false);
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <button onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))} style={{ background: "none", border: "none", cursor: "pointer", color: BROWN }}><ChevronLeft size={20} /></button>
        <span style={{ fontSize: 15, fontWeight: 700, color: BROWN }}>{monthLabel(monthDate)}</span>
        <button onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))} style={{ background: "none", border: "none", cursor: "pointer", color: BROWN }}><ChevronRight size={20} /></button>
      </div>

      <div className="jf-card" style={{ padding: 12, marginBottom: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 4 }}>
          {WEEKDAYS.map((w) => <div key={w} style={{ textAlign: "center", fontSize: 10, color: "#A9877A", fontWeight: 600 }}>{w}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
          {cells.map((d, i) => {
            if (!d) return <div key={i} style={{ minHeight: 64 }} />;
            const k = dateKey(d);
            const dayPosts = posts.filter((p) => p.date === k).map((p) => ({ kind: "post", id: p.id, title: p.title, color: contentCategories.find((c) => c.id === p.categoryId)?.color }));
            const dayTasks = tasks.filter((t) => t.date === k).map((t) => ({ kind: "task", id: t.id, title: t.title, color: taskCategories.find((c) => c.id === t.categoryId)?.color }));
            const dayItems = [...dayTasks, ...dayPosts];
            const shown = dayItems.slice(0, 2);
            const extra = dayItems.length - shown.length;
            return (
              <div key={i} onClick={() => setDayPanel(k)} style={{ minHeight: 64, borderRadius: 8, background: "#F8EDEE", padding: 4, cursor: "pointer", overflow: "hidden" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: BROWN, marginBottom: 2 }}>{d.getDate()}</div>
                {shown.map((it) => (
                  <div key={`${it.kind}-${it.id}`} style={{ fontSize: 9, fontWeight: 600, color: BROWN, background: it.color || "#F2D9DF", borderRadius: 4, padding: "1px 4px", marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.title}</div>
                ))}
                {extra > 0 && <div style={{ fontSize: 9, color: "#A9877A", fontWeight: 600 }}>+{extra} más</div>}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="jf-btn-primary" onClick={() => openNewPost({ date: todayKey() })}><Plus size={16} />Agregar</button>
        <button className="jf-btn-secondary" onClick={() => setCatModalOpen(true)}><Plus size={16} />Nueva categoría</button>
      </div>

      {dayPanel && (
        <Modal title={dayPanel} onClose={() => setDayPanel(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
            {tasks.filter((t) => t.date === dayPanel).length === 0 && posts.filter((p) => p.date === dayPanel).length === 0 && <EmptyHint text="Sin nada agendado este día." />}
            {tasks.filter((t) => t.date === dayPanel).map((t) => {
              const cat = taskCategories.find((c) => c.id === t.categoryId);
              return (
                <div key={`task-${t.id}`} onClick={() => openEditTask(t)} style={{ display: "flex", alignItems: "center", gap: 10, background: "#F8EDEE", borderRadius: 12, padding: "10px 12px", cursor: "pointer" }}>
                  <ListTodo size={15} color="#C97B93" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: BROWN }}>{t.title}</div>
                    <div style={{ fontSize: 11, color: "#A9877A" }}>{t.time || "Sin hora"} · Tarea</div>
                  </div>
                  {cat && <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: cat.color, color: BROWN }}>{cat.name}</span>}
                </div>
              );
            })}
            {posts.filter((p) => p.date === dayPanel).map((p) => {
              const cat = contentCategories.find((c) => c.id === p.categoryId);
              return (
                <div key={`post-${p.id}`} onClick={() => openEditPost(p)} style={{ display: "flex", alignItems: "center", gap: 10, background: "#F8EDEE", borderRadius: 12, padding: "10px 12px", cursor: "pointer" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: BROWN }}>{p.title}</div>
                    <div style={{ fontSize: 11, color: "#A9877A" }}>{p.time || "Sin hora"}{p.platform ? ` · ${p.platform}` : ""} · {CONTENT_STATUS.find((s) => s.id === p.status)?.label}</div>
                  </div>
                  {cat && <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: cat.color, color: BROWN }}>{cat.name}</span>}
                </div>
              );
            })}
          </div>
          <button className="jf-btn-primary" onClick={() => openNewPost({ date: dayPanel })}><Plus size={16} />Agregar</button>
        </Modal>
      )}

      {catModalOpen && (
        <Modal title="Nueva categoría" onClose={() => setCatModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={newCatName} onChange={(e) => setNewCatName(e.target.value)} /></Field>
          <Field label="Tipo">
            <div style={{ display: "flex", gap: 8 }}>
              <div className={`jf-tab ${newCatType === "contenido" ? "active" : ""}`} onClick={() => setNewCatType("contenido")}>Contenido (redes)</div>
              <div className={`jf-tab ${newCatType === "general" ? "active" : ""}`} onClick={() => setNewCatType("general")}>General (eventos, citas)</div>
            </div>
          </Field>
          <p style={{ fontSize: 12, color: "#A9877A", margin: "0 0 4px" }}>Solo las categorías de tipo Contenido van a pedir plataforma.</p>
          <Field label="Color asignado">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: 8, background: nextColor(contentCategories) }} />
              <span style={{ fontSize: 12, color: "#A9877A" }}>Se elige solo, para mantener la identidad visual</span>
            </div>
          </Field>
          <button className="jf-btn-primary" style={{ marginTop: 10 }} onClick={addCategory}><Plus size={16} />Crear</button>
        </Modal>
      )}
    </div>
  );
}

function PipelineTab({ posts, contentCategories, openNewPost, openEditPost, pipelineColumns, setPipelineColumns }) {
  const [manageOpen, setManageOpen] = useState(false);
  const [newColName, setNewColName] = useState("");

  function addColumn() {
    if (!newColName.trim()) return;
    setPipelineColumns((c) => [...c, { id: Date.now(), name: newColName.trim() }]);
    setNewColName("");
  }
  function removeColumn(id) {
    setPipelineColumns((c) => c.filter((x) => x.id !== id));
  }
  function moveColumn(id, dir) {
    setPipelineColumns((cols) => {
      const idx = cols.findIndex((c) => c.id === id);
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= cols.length) return cols;
      const copy = [...cols];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy;
    });
  }

  if (pipelineColumns.length === 0) {
    return (
      <div>
        <EmptyHint text="Todavía no creaste columnas para el pipeline." />
        <button className="jf-btn-primary" onClick={() => setManageOpen(true)}><Plus size={16} />Gestionar columnas</button>
        {manageOpen && (
          <ColumnManageModal columns={pipelineColumns} newColName={newColName} setNewColName={setNewColName} addColumn={addColumn} removeColumn={removeColumn} moveColumn={moveColumn} onClose={() => setManageOpen(false)} />
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="jf-scroll" style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 8, marginBottom: 16 }}>
        {pipelineColumns.map((col) => {
          const cards = posts.filter((p) => p.columnId === col.id);
          return (
            <div key={col.id} style={{ minWidth: 220, flexShrink: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: BROWN, marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{col.name}</span>
                <span style={{ fontSize: 11, color: "#A9877A", fontWeight: 600 }}>{cards.length}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {cards.map((p) => {
                  const cat = contentCategories.find((c) => c.id === p.categoryId);
                  return (
                    <div key={p.id} className="jf-card" style={{ padding: "12px 14px", cursor: "pointer" }} onClick={() => openEditPost(p)}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#3A2A1E", marginBottom: 6 }}>{p.title}</div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {cat && <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: cat.color, color: BROWN }}>{cat.name}</span>}
                        {p.date && <span style={{ fontSize: 10, color: "#A9877A" }}>{p.date}</span>}
                      </div>
                    </div>
                  );
                })}
                <button className="jf-btn-secondary" style={{ padding: "8px 12px", fontSize: 12, justifyContent: "center" }} onClick={() => openNewPost({ columnId: col.id })}><Plus size={14} />Agregar</button>
              </div>
            </div>
          );
        })}
      </div>
      <button className="jf-btn-secondary" onClick={() => setManageOpen(true)}><Plus size={16} />Gestionar columnas</button>
      {manageOpen && (
        <ColumnManageModal columns={pipelineColumns} newColName={newColName} setNewColName={setNewColName} addColumn={addColumn} removeColumn={removeColumn} moveColumn={moveColumn} onClose={() => setManageOpen(false)} />
      )}
    </div>
  );
}

function ColumnManageModal({ columns, newColName, setNewColName, addColumn, removeColumn, moveColumn, onClose }) {
  return (
    <Modal title="Columnas del pipeline" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
        {columns.map((c, i) => (
          <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "#F8EDEE", borderRadius: 12, padding: "8px 12px" }}>
            <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: BROWN }}>{c.name}</span>
            <ChevronUp size={15} color={BROWN} style={{ cursor: "pointer", opacity: i === 0 ? 0.3 : 1 }} onClick={() => moveColumn(c.id, -1)} />
            <ChevronDown size={15} color={BROWN} style={{ cursor: "pointer", opacity: i === columns.length - 1 ? 0.3 : 1 }} onClick={() => moveColumn(c.id, 1)} />
            <Trash2 size={15} color={BROWN} style={{ cursor: "pointer" }} onClick={() => removeColumn(c.id)} />
          </div>
        ))}
        {columns.length === 0 && <span style={{ fontSize: 12, color: "#C9A9A9" }}>Sin columnas todavía.</span>}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input className="jf-input" placeholder="Nombre de la columna" value={newColName} onChange={(e) => setNewColName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addColumn()} />
        <button className="jf-btn-primary" onClick={addColumn} style={{ padding: "10px 14px" }}><Plus size={16} /></button>
      </div>
    </Modal>
  );
}

/* ============ NOTAS ============ */

const SORT_OPTIONS = [
  { id: "modificacion", label: "Última modificación" },
  { id: "creacion", label: "Fecha de creación" },
  { id: "nombre", label: "Nombre" },
];

function NotasSection({ folders, setFolders, subfolders, setSubfolders, notes, setNotes }) {
  const [selectedFolderId, setSelectedFolderId] = useState("all");
  const [selectedSubfolderId, setSelectedSubfolderId] = useState(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("modificacion");
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState(null);
  const [newSubfolderName, setNewSubfolderName] = useState("");
  const [openNoteId, setOpenNoteId] = useState(null);

  const currentSubfolders = subfolders.filter((s) => s.folderId === selectedFolderId);

  let filtered = notes.filter((n) => {
    if (selectedFolderId === "all") return true;
    if (selectedFolderId === "none") return !n.folderId;
    if (n.folderId !== selectedFolderId) return false;
    if (selectedSubfolderId && n.subfolderId !== selectedSubfolderId) return false;
    return true;
  });
  if (search.trim()) {
    const q = search.toLowerCase();
    filtered = filtered.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
  }
  filtered = [...filtered].sort((a, b) => {
    if (sortBy === "nombre") return a.title.localeCompare(b.title);
    if (sortBy === "creacion") return (b.createdAt || "").localeCompare(a.createdAt || "");
    return (b.updatedAt || "").localeCompare(a.updatedAt || "");
  });

  function openNewFolder() {
    setEditingFolder({ id: null, name: "", icon: "", color: PINKS[0] });
    setFolderModalOpen(true);
  }
  function saveFolder() {
    if (!editingFolder.name.trim()) return;
    if (editingFolder.id) setFolders((f) => f.map((x) => (x.id === editingFolder.id ? editingFolder : x)));
    else setFolders((f) => [...f, { ...editingFolder, id: Date.now() }]);
    setFolderModalOpen(false);
  }
  function deleteFolder() {
    setFolders((f) => f.filter((x) => x.id !== editingFolder.id));
    setSubfolders((s) => s.filter((x) => x.folderId !== editingFolder.id));
    if (selectedFolderId === editingFolder.id) setSelectedFolderId("all");
    setFolderModalOpen(false);
  }
  function duplicateFolder() {
    setFolders((f) => [...f, { ...editingFolder, id: Date.now(), name: editingFolder.name + " (copia)" }]);
    setFolderModalOpen(false);
  }
  function moveFolder(id, dir) {
    setFolders((f) => {
      const idx = f.findIndex((x) => x.id === id);
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= f.length) return f;
      const copy = [...f];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy;
    });
  }
  function addSubfolder() {
    if (!newSubfolderName.trim() || selectedFolderId === "all" || selectedFolderId === "none") return;
    setSubfolders((s) => [...s, { id: Date.now(), folderId: selectedFolderId, name: newSubfolderName.trim() }]);
    setNewSubfolderName("");
  }
  function deleteSubfolder(id) {
    setSubfolders((s) => s.filter((x) => x.id !== id));
    if (selectedSubfolderId === id) setSelectedSubfolderId(null);
  }
  function newNote() {
    const id = Date.now();
    setNotes((n) => [...n, { id, folderId: selectedFolderId === "all" || selectedFolderId === "none" ? null : selectedFolderId, subfolderId: selectedSubfolderId, title: "Nueva nota", content: "", tags: "", createdAt: todayKey(), updatedAt: todayKey() }]);
    setOpenNoteId(id);
  }
  function updateNote(id, patch) {
    setNotes((n) => n.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: todayKey() } : x)));
  }
  function deleteNote(id) {
    setNotes((n) => n.filter((x) => x.id !== id));
    setOpenNoteId(null);
  }

  const openNote = notes.find((n) => n.id === openNoteId);

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: BROWN, margin: "0 0 16px" }}>Notas</h1>

      <div className="jf-scroll" style={{ display: "flex", gap: 8, marginBottom: 14, overflowX: "auto" }}>
        <div className={`jf-tab ${selectedFolderId === "all" ? "active" : ""}`} onClick={() => { setSelectedFolderId("all"); setSelectedSubfolderId(null); }}>Todas</div>
        <div className={`jf-tab ${selectedFolderId === "none" ? "active" : ""}`} onClick={() => { setSelectedFolderId("none"); setSelectedSubfolderId(null); }}>Sin carpeta</div>
        {folders.map((f) => (
          <div key={f.id} className={`jf-tab ${selectedFolderId === f.id ? "active" : ""}`} style={{ display: "flex", alignItems: "center", gap: 6 }} onClick={() => { setSelectedFolderId(f.id); setSelectedSubfolderId(null); }}>
            {f.icon || <Folder size={12} />} {f.name}
          </div>
        ))}
      </div>

      {selectedFolderId !== "all" && selectedFolderId !== "none" && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
          <button
            className="jf-btn-secondary"
            style={{ padding: "6px 12px", fontSize: 12 }}
            onClick={() => { setEditingFolder(folders.find((f) => f.id === selectedFolderId)); setFolderModalOpen(true); }}
          >
            Editar carpeta
          </button>
          {currentSubfolders.map((s) => (
            <div key={s.id} className={`jf-tab ${selectedSubfolderId === s.id ? "active" : ""}`} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span onClick={() => setSelectedSubfolderId(s.id)}>{s.name}</span>
              <X size={12} onClick={() => deleteSubfolder(s.id)} style={{ cursor: "pointer" }} />
            </div>
          ))}
          <div style={{ display: "flex", gap: 6 }}>
            <input className="jf-input" style={{ width: 130, padding: "6px 10px" }} placeholder="Subcarpeta" value={newSubfolderName} onChange={(e) => setNewSubfolderName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSubfolder()} />
            <button className="jf-btn-secondary" style={{ padding: "6px 10px" }} onClick={addSubfolder}><Plus size={14} /></button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 180 }}>
          <Search size={15} color="#D89AAE" style={{ position: "absolute", left: 12, top: 11 }} />
          <input className="jf-input" style={{ paddingLeft: 34 }} placeholder="Buscar notas" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="jf-input" style={{ width: 180 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          {SORT_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {filtered.length === 0 && <EmptyHint text="No hay notas acá todavía." />}
        {filtered.map((n) => (
          <div key={n.id} className="jf-card" style={{ padding: "14px 16px", cursor: "pointer" }} onClick={() => setOpenNoteId(n.id)}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#3A2A1E", marginBottom: 4 }}>{n.title || "Sin título"}</div>
            <div style={{ fontSize: 12, color: "#A9877A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.content ? n.content.slice(0, 90) : "Sin contenido"}</div>
            <div style={{ fontSize: 10, color: "#C9A9A9", marginTop: 6 }}>Modificada {n.updatedAt}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="jf-btn-primary" onClick={newNote}><Plus size={16} />Nueva nota</button>
        {(selectedFolderId === "all" || selectedFolderId === "none") && <button className="jf-btn-secondary" onClick={openNewFolder}><Plus size={16} />Nueva carpeta</button>}
      </div>

      {folderModalOpen && editingFolder && (
        <Modal title={editingFolder.id ? "Editar carpeta" : "Nueva carpeta"} onClose={() => setFolderModalOpen(false)}>
          <Field label="Nombre"><input className="jf-input" autoFocus value={editingFolder.name} onChange={(e) => setEditingFolder({ ...editingFolder, name: e.target.value })} /></Field>
          <Field label="Ícono (opcional, un emoji)"><input className="jf-input" value={editingFolder.icon} onChange={(e) => setEditingFolder({ ...editingFolder, icon: e.target.value })} placeholder="📁" /></Field>
          <Field label="Color (opcional)"><ColorPicker value={editingFolder.color} onChange={(c) => setEditingFolder({ ...editingFolder, color: c })} /></Field>
          {editingFolder.id && (
            <Field label="Orden">
              <div style={{ display: "flex", gap: 8 }}>
                <button className="jf-btn-secondary" style={{ padding: "6px 12px" }} onClick={() => moveFolder(editingFolder.id, -1)}><ChevronUp size={14} />Subir</button>
                <button className="jf-btn-secondary" style={{ padding: "6px 12px" }} onClick={() => moveFolder(editingFolder.id, 1)}><ChevronDown size={14} />Bajar</button>
              </div>
            </Field>
          )}
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button className="jf-btn-primary" onClick={saveFolder}><Plus size={16} />Guardar</button>
            {editingFolder.id && <button className="jf-btn-secondary" onClick={duplicateFolder}><Copy size={16} />Duplicar</button>}
            {editingFolder.id && <button className="jf-btn-danger" onClick={deleteFolder}><Trash2 size={15} />Eliminar</button>}
          </div>
        </Modal>
      )}

      {openNote && <NoteEditor note={openNote} onChange={(patch) => updateNote(openNote.id, patch)} onClose={() => setOpenNoteId(null)} onDelete={() => deleteNote(openNote.id)} />}
    </div>
  );
}

function NoteEditor({ note, onChange, onClose, onDelete }) {
  const taRef = React.useRef(null);

  function insert(snippet) {
    const ta = taRef.current;
    if (!ta) { onChange({ content: note.content + snippet }); return; }
    const start = ta.selectionStart, end = ta.selectionEnd;
    const newVal = note.content.slice(0, start) + snippet + note.content.slice(end);
    onChange({ content: newVal });
    requestAnimationFrame(() => { ta.focus(); const pos = start + snippet.length; ta.setSelectionRange(pos, pos); });
  }

  return (
    <Modal title="Nota" onClose={onClose} wide>
      <Field label="Título">
        <input className="jf-input" value={note.title} onChange={(e) => onChange({ title: e.target.value })} />
      </Field>
      <Field label="Contenido">
        <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
          <button className="jf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => insert("\n## Encabezado\n")}><Heading2 size={14} /></button>
          <button className="jf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => insert("\n- Ítem\n")}><ListTodo size={14} /></button>
          <button className="jf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => insert("\n[ ] Pendiente\n")}><ListChecks size={14} /></button>
          <button className="jf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => insert("\n---\n")}><Minus size={14} /></button>
          <button className="jf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => insert("[texto](https://)")}><Link2 size={14} /></button>
        </div>
        <textarea
          ref={taRef}
          className="jf-input"
          style={{ minHeight: 220, resize: "vertical", fontFamily: "inherit", lineHeight: 1.6 }}
          value={note.content}
          onChange={(e) => onChange({ content: e.target.value })}
          placeholder="Escribí acá... usá los botones de arriba para encabezados, listas, casillas, separadores y enlaces"
        />
      </Field>
      <Field label="Etiquetas (opcional)"><input className="jf-input" value={note.tags} onChange={(e) => onChange({ tags: e.target.value })} placeholder="separadas por coma" /></Field>
      <p style={{ fontSize: 11, color: "#C9A9A9", margin: "0 0 10px" }}>Creada {note.createdAt} · Modificada {note.updatedAt} · se guarda sola</p>
      <button className="jf-btn-danger" onClick={onDelete}><Trash2 size={15} />Eliminar nota</button>
    </Modal>
  );
}

function EmptyHint({ text }) {
  return (
    <div style={{ textAlign: "center", padding: "30px 10px", color: "#C9A9A9", fontSize: 13 }}>{text}</div>
  );
}

function SignOutButton() {
  return (
    <button
      onClick={() => supabase.auth.signOut()}
      style={{
        position: "fixed", bottom: 16, right: 16, zIndex: 100,
        background: "#F8EDEE", color: "#5C2E00", border: "none", borderRadius: 999,
        padding: "8px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer",
      }}
    >
      Cerrar sesión
    </button>
  );
}

export default function App() {
  return (
    <AuthGate>
      {(session: Session) => (
        <>
          <Josefina userId={session.user.id} />
          <SignOutButton />
        </>
      )}
    </AuthGate>
  );
}
