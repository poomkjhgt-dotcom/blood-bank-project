class User{
    constructor(name){
        this.name = name;
    }
}

class Admin extends User{
    constructor(name){
        super(name);
        this.role = "admin";
    }
}

class Request{
    constructor(user,type,mode){
        this.user = user;
        this.type = type;
        this.mode = mode;
        this.status = "pending";
    }
}

class BloodBank{
    constructor(){
        this.stock = JSON.parse(localStorage.getItem("stock")) || {A:5,B:5,O:5,AB:5};
        this.requests = JSON.parse(localStorage.getItem("requests")) || [];
    }

    save(){
        localStorage.setItem("stock", JSON.stringify(this.stock));
        localStorage.setItem("requests", JSON.stringify(this.requests));
    }

    changeStock(type,amount){
        if(this.stock[type] + amount < 0) return false;
        this.stock[type] += amount;
        this.save();
        return true;
    }

    addRequest(request){
        this.requests.push(request);
        this.save();
    }

    processRequest(index){
        let r = this.requests[index];

        if(r.mode === "donate"){
            this.stock[r.type]++;
        } else {
            if(this.stock[r.type] <= 0) return false;
            this.stock[r.type]--;
        }

        r.status = "approved";
        this.save();
        return true;
    }
}

const bank = new BloodBank();
let currentUser = null;
let currentRole = "";

/* ===== FIX UI LOAD ===== */
window.onload = function(){
    document.getElementById("app").classList.add("hidden");
};

/* ===== UI FUNCTIONS ===== */

function updateStock(){
    let html="";
    for(let type in bank.stock){
        html += `
        <div class="stock">
            <h4>${type}</h4>
            <p>${bank.stock[type]} ถุง</p>
        </div>`;
    }
    document.getElementById("stockDisplay").innerHTML = html;
}

function renderAdminStockControl(){
    if(currentRole !== "admin") return;

    let html="";
    for(let type in bank.stock){
        html += `
        <div class="admin-stock-row">
            <span><b>${type}</b> : ${bank.stock[type]} ถุง</span>
            <div>
                <button class="btn-blue" onclick="adjustStock('${type}',1)">+</button>
                <button class="btn-red" onclick="adjustStock('${type}',-1)">-</button>
            </div>
        </div>`;
    }
    document.getElementById("adminStockControl").innerHTML = html;
}

function adjustStock(type,amount){
    let success = bank.changeStock(type,amount);
    if(!success){
        alert("สต๊อกห้ามติดลบ");
        return;
    }

    updateStock();
    renderAdminStockControl();
}

function renderRequests(){
    let html="";
    bank.requests.forEach((r,i)=>{
        html += `
        <div class="card request-card ${r.mode==='donate'?'donate':'receive'}">
            <p><b>${r.mode==="donate"?"บริจาค":"ขอรับเลือด"}</b></p>
            <p>ชื่อ: ${r.user}</p>
            <p>กรุ๊ป: ${r.type}</p>
            <p>สถานะ: ${r.status}</p>
            ${currentRole==="admin" && r.status==="pending"
            ? `<button class="btn-gray" onclick="approve(${i})">ยืนยัน</button>`:""}
        </div>`;
    });

    document.getElementById("requestList").innerHTML = html;
}

function login(){
    let name = document.getElementById("username").value;
    let role = document.getElementById("role").value;

    if(!name){
        alert("กรอกชื่อ");
        return;
    }

    currentUser = role === "admin" ? new Admin(name) : new User(name);
    currentRole = role;

    document.getElementById("loginPage").style.display = "none";
    document.getElementById("app").style.display = "block";

    document.getElementById("currentUser").innerText = name + " (" + role + ")";

    if(role === "admin"){
        document.getElementById("adminPanel").style.display = "block";
        renderAdminStockControl();
    } else {
        document.getElementById("userPanel").style.display = "block";
    }

    updateStock();
    renderRequests();
}

function logout(){
    if(confirm("ออกจากระบบ?")){
        location.reload();
    }
}

function createRequest(mode){
    let type = document.getElementById("bloodType").value;
    let request = new Request(currentUser.name,type,mode);
    bank.addRequest(request);
    renderRequests();
}

function approve(index){
    let success = bank.processRequest(index);
    if(!success){
        alert("เลือดไม่พอ");
    }

    updateStock();
    renderAdminStockControl();
    renderRequests();
}

function approveAll(){
    bank.requests.forEach((r,i)=>{
        if(r.status === "pending"){
            bank.processRequest(i);
        }
    });

    updateStock();
    renderAdminStockControl();
    renderRequests();
}