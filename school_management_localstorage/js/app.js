/* School Management System - browser LocalStorage demo.
   Demo admin login: admin@sms.local / Admin123!
   This is a learning project, not secure production authentication. */

const DB_KEY = "sms_local_db_v1";
const SESSION_KEY = "sms_local_session_v1";

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const uid = (prefix="id") => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,7)}`;
const clean = value => String(value ?? "").trim();
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const dateNow = () => new Date().toISOString().slice(0,10);

function defaultDB(){
  return {
    users:[{id:"admin_1",name:"School Admin",email:"admin@sms.local",password:"Admin123!",role:"admin",createdAt:new Date().toISOString()}],
    students:[], teachers:[], classes:[], attendance:[], fees:[]
  };
}
function readDB(){
  try {
    const data=JSON.parse(localStorage.getItem(DB_KEY));
    if(data && Array.isArray(data.users)) return {...defaultDB(),...data};
  } catch(e) {}
  const fresh=defaultDB(); writeDB(fresh); return fresh;
}
function writeDB(db){ localStorage.setItem(DB_KEY,JSON.stringify(db)); }
let db=readDB();
let currentUser=null;
let activePage="dashboard";
let toastTimer;

function toast(message){
  const el=$("#toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2600);
}
function setMessage(id,msg,type="error"){
  const el=$("#"+id); if(el){el.textContent=msg;el.className="message "+type;}
}
function getSession(){
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch(e){return null;}
}
function saveSession(user){sessionStorage.setItem(SESSION_KEY,JSON.stringify({id:user.id}));}
function logout(){sessionStorage.removeItem(SESSION_KEY);currentUser=null;showAuth("login");}
function findCurrentUser(){
  const session=getSession(); return session ? db.users.find(u=>u.id===session.id) || null : null;
}
function showAuth(tab="login"){
  $("#appView").classList.add("hidden"); $("#authView").classList.remove("hidden");
  switchAuthTab(tab);
}
function switchAuthTab(tab){
  $$("[data-auth-tab]").forEach(b=>b.classList.toggle("active",b.dataset.authTab===tab));
  $("#loginForm").classList.toggle("hidden",tab!=="login");
  $("#signupForm").classList.toggle("hidden",tab!=="signup");
}
function showApp(){
  $("#authView").classList.add("hidden"); $("#appView").classList.remove("hidden");
  $("#sideName").textContent=currentUser.name; $("#sideRole").textContent=currentUser.role;
  $("#sideAvatar").textContent=currentUser.name.charAt(0).toUpperCase();
  $("#topName").textContent=currentUser.name; $("#topAvatar").textContent=currentUser.name.charAt(0).toUpperCase();
  renderNavigation(); navigate("dashboard");
}
function renderNavigation(){
  const common=[["dashboard","▦","Dashboard"],["profile","◎","My Profile"]];
  const admin=[["students","♙","Students"],["teachers","♧","Teachers"],["classes","▤","Classes"],["attendance","✓","Attendance"],["fees","＄","Fees"]];
  const teacher=[["students","♙","My Students"],["classes","▤","Classes"],["attendance","✓","Attendance"]];
  const student=[["attendance","✓","My Attendance"],["fees","＄","My Fees"]];
  const items=currentUser.role==="admin"?[...common,...admin]:currentUser.role==="teacher"?[...common,...teacher]:[...common,...student];
  $("#navigation").innerHTML=items.map(([id,icon,label])=>`<button class="nav-link ${activePage===id?"active":""}" data-page="${id}"><span>${icon}</span>${label}</button>`).join("");
}
function navigate(page){
  activePage=page; $("#sidebar").classList.remove("open"); renderNavigation();
  const titles={dashboard:"Dashboard",profile:"My Profile",students:"Students",teachers:"Teachers",classes:"Classes",attendance:"Attendance",fees:"Fees"};
  $("#pageTitle").textContent=titles[page]||"Dashboard";
  $("#pageSubtitle").textContent=`Welcome, ${currentUser.name}`;
  const allowed=currentUser.role==="admin"?["dashboard","profile","students","teachers","classes","attendance","fees"]:currentUser.role==="teacher"?["dashboard","profile","students","classes","attendance"]:["dashboard","profile","attendance","fees"];
  if(!allowed.includes(page)){toast("You do not have access to this section.");page="dashboard";activePage=page;renderNavigation();}
  const renderer={dashboard:renderDashboard,profile:renderProfile,students:renderStudents,teachers:renderTeachers,classes:renderClasses,attendance:renderAttendance,fees:renderFees};
  $("#pageContent").innerHTML=(renderer[page]||renderDashboard)();
  bindPageActions();
}
function stat(label,value,icon){return `<div class="stat-card"><div class="stat-icon">${icon}</div><span class="stat-label">${label}</span><strong>${value}</strong><small>Current records</small></div>`;}
function renderDashboard(){
  const studentCount=db.students.length, teacherCount=db.teachers.length, classCount=db.classes.length;
  const attendanceToday=db.attendance.filter(a=>a.date===dateNow()).length;
  let extra=currentUser.role==="student"?`<p>Your student account is ready. Your attendance and fee records appear here when the school adds them.</p>`:currentUser.role==="teacher"?`<p>Use the Attendance section to record attendance for your classes.</p>`:`<p>Manage your school's student, teacher, class, attendance and fee records.</p>`;
  return `<section class="welcome"><div><h1>Hello, ${esc(currentUser.name)}!</h1>${extra}</div><span class="pill ${currentUser.role}">${esc(currentUser.role)} account</span></section>
  <section class="stats">${stat("Students",studentCount,"S")}${stat("Teachers",teacherCount,"T")}${stat("Classes",classCount,"C")}${stat("Attendance today",attendanceToday,"✓")}</section>
  <section class="panel"><div class="panel-head"><div><h3>Quick overview</h3><p>School data saved in this browser</p></div></div>
  <p class="subtext">Use the menu to open each module. Admin can manage records. Teachers can take attendance. Students can view their own attendance and fee records.</p></section>`;
}
function renderProfile(){
  return `<section class="panel"><div class="panel-head"><div><h3>My Profile</h3><p>Your account information</p></div></div>
  <div class="profile-grid"><div class="info-box"><small>Full name</small><b>${esc(currentUser.name)}</b></div><div class="info-box"><small>Email</small><b>${esc(currentUser.email)}</b></div><div class="info-box"><small>Account type</small><b>${esc(currentUser.role)}</b></div><div class="info-box"><small>Joined</small><b>${new Date(currentUser.createdAt).toLocaleDateString()}</b></div></div></section>`;
}
function table(headers,rows,empty="No records found"){
  return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="empty">${empty}</td></tr>`}</tbody></table></div>`;
}
function renderStudents(){
  const list=currentUser.role==="teacher"?db.students.filter(s=>!s.teacherId||s.teacherId===currentUser.id):db.students;
  const rows=list.map(s=>`<tr><td>${esc(s.studentId)}</td><td>${esc(s.name)}</td><td>${esc(s.email)}</td><td>${esc(className(s.classId))}</td><td><span class="pill">${esc(s.status)}</span></td>${currentUser.role==="admin"?`<td><button class="btn danger" data-delete="student" data-id="${s.id}">Delete</button></td>`:""}</tr>`).join("");
  return `<section class="panel"><div class="panel-head"><div><h3>${currentUser.role==="admin"?"Student Management":"My Students"}</h3><p>${list.length} student record(s)</p></div>${currentUser.role==="admin"?'<button class="btn primary" data-action="add-student">+ Add student</button>':""}</div>
  ${table(["Student ID","Name","Email","Class","Status",...(currentUser.role==="admin"?["Action"]:[])],rows)}</section>`;
}
function renderTeachers(){
  const rows=db.teachers.map(t=>`<tr><td>${esc(t.name)}</td><td>${esc(t.email)}</td><td>${esc(t.subject||"-")}</td><td>${esc(t.phone||"-")}</td><td><button class="btn danger" data-delete="teacher" data-id="${t.id}">Delete</button></td></tr>`).join("");
  return `<section class="panel"><div class="panel-head"><div><h3>Teacher Management</h3><p>${db.teachers.length} teacher record(s)</p></div><button class="btn primary" data-action="add-teacher">+ Add teacher</button></div>${table(["Name","Email","Subject","Phone","Action"],rows)}</section>`;
}
function renderClasses(){
  const rows=db.classes.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.grade||"-")}</td><td>${esc(c.room||"-")}</td><td>${db.students.filter(s=>s.classId===c.id).length}</td>${currentUser.role==="admin"?`<td><button class="btn danger" data-delete="class" data-id="${c.id}">Delete</button></td>`:""}</tr>`).join("");
  return `<section class="panel"><div class="panel-head"><div><h3>Classes</h3><p>Class and section records</p></div>${currentUser.role==="admin"?'<button class="btn primary" data-action="add-class">+ Add class</button>':""}</div>${table(["Class","Grade","Room","Students",...(currentUser.role==="admin"?["Action"]:[])],rows)}</section>`;
}
function className(id){return db.classes.find(c=>c.id===id)?.name||"Unassigned";}
function renderAttendance(){
  const ownStudent=currentUser.role==="student";
  const rows=db.attendance.filter(a=>!ownStudent||a.studentId===currentUser.id)
    .filter(a=>currentUser.role!=="teacher"||!a.teacherId||a.teacherId===currentUser.id)
    .sort((a,b)=>b.date.localeCompare(a.date))
    .map(a=>`<tr><td>${esc(db.students.find(s=>s.id===a.studentId)?.name||currentUser.name)}</td><td>${esc(a.date)}</td><td><span class="pill ${a.status==="absent"?"inactive":""}">${esc(a.status)}</span></td><td>${esc(a.note||"-")}</td></tr>`).join("");
  return `<section class="panel"><div class="panel-head"><div><h3>${ownStudent?"My Attendance":"Attendance Register"}</h3><p>${ownStudent?"Your attendance history":"Record and review student attendance"}</p></div>${!ownStudent?'<button class="btn primary" data-action="take-attendance">+ Mark attendance</button>':""}</div>${table(["Student","Date","Status","Note"],rows)}</section>`;
}
function renderFees(){
  const ownStudent=currentUser.role==="student";
  const rows=db.fees.filter(f=>!ownStudent||f.studentId===currentUser.id)
    .map(f=>`<tr><td>${esc(db.students.find(s=>s.id===f.studentId)?.name||currentUser.name)}</td><td>Rs. ${Number(f.amount).toLocaleString()}</td><td>${esc(f.month)}</td><td><span class="pill ${f.status==="unpaid"?"inactive":""}">${esc(f.status)}</span></td></tr>`).join("");
  return `<section class="panel"><div class="panel-head"><div><h3>${ownStudent?"My Fees":"Fee Management"}</h3><p>${ownStudent?"Your fee records":"Track student fee payments"}</p></div>${currentUser.role==="admin"?'<button class="btn primary" data-action="add-fee">+ Add fee</button>':""}</div>${table(["Student","Amount","Month","Status"],rows)}</section>`;
}
function studentOptions(){return db.students.map(s=>`<option value="${s.id}">${esc(s.name)} (${esc(s.studentId)})</option>`).join("");}
function classOptions(){return db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");}
function showModal(title,body,onSave){
  const root=$("#modalRoot");
  root.innerHTML=`<div class="modal-backdrop"><div class="modal"><h3>${title}</h3><form id="modalForm">${body}<div class="modal-actions"><button type="button" class="btn secondary" data-close>Cancel</button><button class="btn primary" type="submit">Save</button></div><div id="modalError" class="message error"></div></form></div></div>`;
  $("[data-close]",root).onclick=()=>root.innerHTML="";
  $(".modal-backdrop",root).addEventListener("click",e=>{if(e.target.classList.contains("modal-backdrop"))root.innerHTML="";});
  $("#modalForm",root).onsubmit=e=>{e.preventDefault();const result=onSave(new FormData(e.currentTarget));if(result!==false)root.innerHTML="";};
}
function bindPageActions(){
  $$("[data-page]").forEach(b=>b.onclick=()=>navigate(b.dataset.page));
  $$("[data-action]").forEach(b=>b.onclick=()=>openAddForm(b.dataset.action));
  $$("[data-delete]").forEach(b=>b.onclick=()=>deleteRecord(b.dataset.delete,b.dataset.id));
}
function openAddForm(action){
  if(action==="add-student")showModal("Add student",`
    <div class="form-grid">
    <div class="span-2"><label>Full name</label><input name="name" required maxlength="80"></div>
    <div><label>Email</label><input name="email" type="email" required></div>
    <div><label>Student ID</label><input name="studentId" required></div>
    <div><label>Class</label><select name="classId"><option value="">Unassigned</option>${classOptions()}</select></div>
    <div><label>Status</label><select name="status"><option>active</option><option>inactive</option></select></div>
    </div>`,f=>{
      const email=clean(f.get("email")).toLowerCase();
      if(db.students.some(s=>s.email.toLowerCase()===email)||db.users.some(u=>u.email===email)){ $("#modalError").textContent="This email is already in use.";return false;}
      db.students.push({id:uid("student"),name:clean(f.get("name")),email,studentId:clean(f.get("studentId")),classId:f.get("classId"),status:f.get("status"),teacherId:""});
      writeDB(db);navigate("students");toast("Student added.");
    });
  if(action==="add-teacher")showModal("Add teacher",`
    <label>Full name</label><input name="name" required>
    <label>Email</label><input name="email" type="email" required>
    <label>Subject</label><input name="subject">
    <label>Phone</label><input name="phone">`,f=>{
      const email=clean(f.get("email")).toLowerCase();
      if(db.teachers.some(t=>t.email.toLowerCase()===email)||db.users.some(u=>u.email===email)){ $("#modalError").textContent="This email is already in use.";return false;}
      db.teachers.push({id:uid("teacher"),name:clean(f.get("name")),email,subject:clean(f.get("subject")),phone:clean(f.get("phone"))});
      writeDB(db);navigate("teachers");toast("Teacher added.");
    });
  if(action==="add-class")showModal("Add class",`
    <label>Class name</label><input name="name" required placeholder="e.g. Grade 6 - A">
    <label>Grade</label><input name="grade" placeholder="e.g. 6">
    <label>Room</label><input name="room" placeholder="e.g. Room 12">`,f=>{
      db.classes.push({id:uid("class"),name:clean(f.get("name")),grade:clean(f.get("grade")),room:clean(f.get("room"))});
      writeDB(db);navigate("classes");toast("Class added.");
    });
  if(action==="take-attendance")showModal("Mark attendance",`
    <label>Student</label><select name="studentId" required>${studentOptions()}</select>
    <label>Date</label><input name="date" type="date" value="${dateNow()}" required>
    <label>Status</label><select name="status"><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select>
    <label>Note</label><input name="note" maxlength="120">`,f=>{
      if(!db.students.length){$("#modalError").textContent="Add a student first.";return false;}
      const studentId=f.get("studentId"),date=f.get("date");
      const existing=db.attendance.find(a=>a.studentId===studentId&&a.date===date);
      if(existing){existing.status=f.get("status");existing.note=clean(f.get("note"));existing.teacherId=currentUser.id;}
      else db.attendance.push({id:uid("att"),studentId,date,status:f.get("status"),note:clean(f.get("note")),teacherId:currentUser.id});
      writeDB(db);navigate("attendance");toast("Attendance saved.");
    });
  if(action==="add-fee")showModal("Add fee record",`
    <label>Student</label><select name="studentId" required>${studentOptions()}</select>
    <label>Amount (PKR)</label><input name="amount" type="number" min="1" required>
    <label>Month / Period</label><input name="month" required placeholder="e.g. December 2026">
    <label>Status</label><select name="status"><option value="unpaid">Unpaid</option><option value="paid">Paid</option></select>`,f=>{
      if(!db.students.length){$("#modalError").textContent="Add a student first.";return false;}
      db.fees.push({id:uid("fee"),studentId:f.get("studentId"),amount:Number(f.get("amount")),month:clean(f.get("month")),status:f.get("status")});
      writeDB(db);navigate("fees");toast("Fee record added.");
    });
}
function deleteRecord(type,id){
  if(!confirm("Delete this record? This cannot be undone."))return;
  const map={student:"students",teacher:"teachers",class:"classes"};
  const key=map[type]; if(!key)return;
  db[key]=db[key].filter(item=>item.id!==id);
  if(type==="student"){db.attendance=db.attendance.filter(a=>a.studentId!==id);db.fees=db.fees.filter(f=>f.studentId!==id);}
  writeDB(db);navigate(type==="class"?"classes":type==="teacher"?"teachers":"students");toast("Record deleted.");
}

document.addEventListener("DOMContentLoaded",()=>{
  $("#year").textContent=new Date().getFullYear();
  setTimeout(()=>{
    $("#splash").classList.add("hidden");
    db=readDB();
    currentUser=findCurrentUser();
    if(currentUser)showApp();else showAuth("login");
  },1100);

  $$("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>switchAuthTab(b.dataset.authTab)));
  $("#loginForm").addEventListener("submit",e=>{
    e.preventDefault();
    const email=clean($("#loginEmail").value).toLowerCase(),password=$("#loginPassword").value;
    const user=db.users.find(u=>u.email.toLowerCase()===email&&u.password===password);
    if(!user){setMessage("loginMessage","Incorrect email or password.");return;}
    currentUser=user;saveSession(user);setMessage("loginMessage","Login successful.","success");showApp();
  });
  $("#signupForm").addEventListener("submit",e=>{
    e.preventDefault();
    const name=clean($("#signupName").value),email=clean($("#signupEmail").value).toLowerCase(),password=$("#signupPassword").value,role=$("#signupRole").value;
    if(name.length<2){setMessage("signupMessage","Please enter your full name.");return;}
    if(password.length<6){setMessage("signupMessage","Password must be at least 6 characters.");return;}
    if(db.users.some(u=>u.email.toLowerCase()===email)){setMessage("signupMessage","This email is already registered.");return;}
    const user={id:uid("user"),name,email,password,role,createdAt:new Date().toISOString()};
    db.users.push(user);
    if(role==="student")db.students.push({id:user.id,name,email,studentId:"ST-"+String(db.students.length+1).padStart(3,"0"),classId:"",status:"active",teacherId:""});
    if(role==="teacher")db.teachers.push({id:user.id,name,email,subject:"",phone:""});
    writeDB(db);setMessage("signupMessage","Account created. You can now login.","success");
    $("#signupForm").reset();
  });
  $("#logoutBtn").addEventListener("click",logout);
  $("#menuToggle").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
});
