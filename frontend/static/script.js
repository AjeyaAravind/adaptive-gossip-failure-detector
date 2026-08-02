/* ==========================================================
        ADRAP Dashboard
        Manager Architecture
==========================================================*/


/* ==========================================================
                    APPLICATION
==========================================================*/

const App = {

    version: "2.0",

    api: "/cluster",

    pollRate: 1000,

    timer: null,

    started: false

};

function updateSliderLabels(){
    const latencyValue = DOM.get("latency-value");
    const packetValue = DOM.get("packet-value");
    const delayValue = DOM.get("delay-value");

    if (latencyValue) {
        latencyValue.textContent = `${DOM.get("latency-slider").value} ms`;
    }

    if (packetValue) {
        packetValue.textContent = `${DOM.get("packet-slider").value}%`;
    }

    if (delayValue) {
        delayValue.textContent = `${DOM.get("delay-slider").value} ms`;
    }
}



/* ==========================================================
                    STATE MANAGER
==========================================================*/

const StateManager = {

    current: null,

    previous: null,

    set(data){

        this.previous = this.current;

        this.current = data;

    },

    get(){

        return this.current;

    },

    old(){

        return this.previous;

    }

};



/* ==========================================================
                    API MANAGER
==========================================================*/

const APIManager = {

    async fetchCluster(){

        try{

            const response = await fetch(

                App.api,

                {

                    cache:"no-store"

                }

            );

            if (!response.ok) {
                throw new Error(`Request failed (${response.status})`);
            }

            return await response.json();

        }

        catch(error){

            console.error(error);

            return null;

        }

    },



    async get(route){
        const response = await fetch(route);
        if (!response.ok) {
            throw new Error(`Request failed (${response.status})`);
        }
        return response.json();

    },



    async post(route,data){

        const response = await fetch(

            route,

            {

                method:"POST",

                headers:{

                    "Content-Type":"application/json"

                },

                body:JSON.stringify(data)

            }

        );

        if (!response.ok) {
            throw new Error(`Request failed (${response.status})`);
        }

        return response.json();

    }

};



/* ==========================================================
                DASHBOARD MANAGER
==========================================================*/

const Dashboard = {

    async start(){

        const data = await APIManager.fetchCluster();

        if(!data) return;

        StateManager.set(data);

        MetricsManager.initialize();

        NodeManager.initialize();

        TopologyManager.initialize();

        EventManager.initialize();

        ChartManager.initialize();

        ExperimentManager.initialize();

        ControlManager.initialize();

        updateSliderLabels();

        MetricsManager.render();

        NodeManager.render();

        TopologyManager.render();

        EventManager.render();

        ChartManager.render();

        ExperimentManager.render();

        App.started = true;

        this.beginPolling();

    },



    beginPolling(){

        App.timer = setInterval(

            this.update,

            App.pollRate

        );

    },



    async update(){

        const data = await APIManager.fetchCluster();

        if(!data) return;

        StateManager.set(data);

        MetricsManager.update();

        NodeManager.update();

        TopologyManager.update();

        EventManager.update();

        ChartManager.update();

        ExperimentManager.update();

    }

};



/* ==========================================================
                    HELPERS
==========================================================*/

const Helpers = {

    setText(id,value){

        const el=document.getElementById(id);

        if(!el) return;

        if(el.textContent==value) return;

        el.textContent=value;

    },



    create(tag,className){

        const element=document.createElement(tag);

        if(className)

            element.className=className;

        return element;

    },



    svg(tag){

        return document.createElementNS(

            "http://www.w3.org/2000/svg",

            tag

        );

    },



    lerp(a,b,t){

        return a+(b-a)*t;

    }

};

/* ==========================================================
                    SHARED CACHE
==========================================================*/

const DOM = {

    elements:{},

    get(id){

        if(!this.elements[id]){

            this.elements[id]=document.getElementById(id);

        }

        return this.elements[id];

    }

};



/* ==========================================================
                    ANIMATOR
==========================================================*/

const Animator={

    running:new Map(),

    animateNumber(id,target,duration=400){

        const element=DOM.get(id);

        if(!element) return;

        cancelAnimationFrame(this.running.get(id));

        const start=parseFloat(element.textContent)||0;

        const startTime=performance.now();

        const step=(time)=>{

            const progress=Math.min(

                (time-startTime)/duration,

                1

            );

            const value=start+(target-start)*progress;

            element.textContent=Math.round(value);

            if(progress<1){

                this.running.set(

                    id,

                    requestAnimationFrame(step)

                );

            }

        };

        this.running.set(

            id,

            requestAnimationFrame(step)

        );

    },



    animatePercent(id,target,duration=400){

        const element=DOM.get(id);

        if(!element) return;

        cancelAnimationFrame(this.running.get(id));

        const current=parseFloat(element.textContent)||0;

        const startTime=performance.now();

        const step=(time)=>{

            const progress=Math.min(

                (time-startTime)/duration,

                1

            );

            const value=current+(target-current)*progress;

            element.textContent=Math.round(value)+"%";

            if(progress<1){

                this.running.set(

                    id,

                    requestAnimationFrame(step)

                );

            }

        };

        this.running.set(

            id,

            requestAnimationFrame(step)

        );

    }

};



/* ==========================================================
                    BASE MANAGER
==========================================================*/

const BaseManager={

    elements:{},

    initialized:false,

    cache:{},

    initialize(){},

    render(){},

    update(){}

};



/* ==========================================================
                    METRICS MANAGER
==========================================================*/

const MetricsManager={

    ...BaseManager,



    initialize(){

        this.elements={

            alive:DOM.get("alive-nodes"),

            suspect:DOM.get("suspect-nodes"),

            failed:DOM.get("failed-nodes"),

            messages:DOM.get("total-messages"),

            suspicions:DOM.get("total-suspicions"),

            recoveries:DOM.get("total-recoveries"),

            falsePositives:DOM.get("false-positives"),

            convergence:DOM.get("convergence-value"),

            totalNodes:DOM.get("total-nodes"),

            headerHealth:DOM.get("convergence-rate"),

            clusterHealth:DOM.get("cluster-health"),

            networkHealth:DOM.get("network-health"),

            gossipCycles:DOM.get("gossip-cycles"),

            accuracy:DOM.get("accuracy-score"),

            partitions:DOM.get("partition-count"),

            latency:DOM.get("avg-latency"),

            packetLoss:DOM.get("packet-loss-display")

        };

    },



    render(){

        this.update();

    },



    update(){

        const state=StateManager.get();

        if(!state) return;

        const metrics=state.metrics||{};

        const nodes=state.nodes||[];



        let alive=0;

        let suspect=0;

        let failed=0;



        nodes.forEach(node=>{

            switch(

                String(node.status).toLowerCase()

            ){

                case "alive":

                    alive++;

                    break;

                case "suspect":

                    suspect++;

                    break;

                default:

                    failed++;

            }

        });



        Animator.animateNumber(

            "alive-nodes",

            alive

        );



        Animator.animateNumber(

            "suspect-nodes",

            suspect

        );



        Animator.animateNumber(

            "failed-nodes",

            failed

        );



        Animator.animateNumber(

            "total-nodes",

            nodes.length

        );



        Animator.animateNumber(

            "total-messages",

            metrics.total_messages||0

        );



        Animator.animateNumber(

            "total-suspicions",

            metrics.total_suspicions||0

        );



        Animator.animateNumber(

            "total-recoveries",

            metrics.total_recoveries||0

        );



        Animator.animateNumber(

            "false-positives",

            metrics.false_positives||0

        );



        Animator.animateNumber(

            "gossip-cycles",

            metrics.gossip_cycles||0

        );



        Animator.animatePercent(

            "convergence-value",

            Math.round(metrics.convergence||100)

        );



        Animator.animatePercent(

            "convergence-rate",

            Math.round(metrics.convergence||100)

        );



        Animator.animatePercent(

            "accuracy-score",

            Math.round(metrics.accuracy||100)

        );



        Helpers.setText(

            "avg-latency",

            (metrics.average_latency||0)+" ms"

        );



        Helpers.setText(

            "packet-loss-display",

            (metrics.packet_loss||0)+"%"

        );



        Helpers.setText(

            "partition-count",

            metrics.active_partitions||0

        );



        let health="HEALTHY";



        const percentage=(alive/Math.max(nodes.length,1))*100;



        if(percentage<40)

            health="CRITICAL";



        else if(percentage<75)

            health="DEGRADED";



        Helpers.setText(

            "cluster-health",

            health

        );



        Helpers.setText(

            "network-health",

            health==="HEALTHY"

                ?"Excellent"

                :health==="DEGRADED"

                    ?"Moderate"

                    :"Poor"

        );

    }

};



/* ==========================================================
                    NODE MANAGER
==========================================================*/
















/* ==========================================================
                    EVENT MANAGER
==========================================================*/

const EventManager={

    ...BaseManager,

    initialize(){
        this.elements = {
            feed: DOM.get("event-feed")
        };
    },

    render(){
        this.update();
    },

    update(){
        const state = StateManager.get();
        const events = state?.events || [];
        const feed = this.elements.feed;

        if (!feed) return;

        feed.innerHTML = "";

        events.slice(-12).reverse().forEach((event) => {
            const entry = Helpers.create("div", "event-item");
            entry.textContent = event;
            feed.appendChild(entry);
        });
    }

};


/* ==========================================================
                    CHART MANAGER
==========================================================*/

const ChartManager={

    ...BaseManager,

    charts: {},

    initialize(){
        this.statusCanvas = DOM.get("statusChart");
        this.convergenceCanvas = DOM.get("convergenceChart");

        if (window.Chart && this.statusCanvas && this.convergenceCanvas) {
            this.charts.status = new window.Chart(this.statusCanvas.getContext("2d"), {
                type: "doughnut",
                data: {
                    labels: ["Alive", "Suspect", "Failed"],
                    datasets: [{
                        data: [0, 0, 0],
                        backgroundColor: ["#38d996", "#ffb020", "#ef4444"]
                    }]
                },
                options: { responsive: true, plugins: { legend: { position: "bottom" } } }
            });

            this.charts.convergence = new window.Chart(this.convergenceCanvas.getContext("2d"), {
                type: "line",
                data: {
                    labels: [],
                    datasets: [{
                        label: "Convergence %",
                        data: [],
                        borderColor: "#66e0ff",
                        backgroundColor: "rgba(102, 224, 255, 0.2)",
                        fill: true,
                        tension: 0.3
                    }]
                },
                options: { responsive: true, scales: { y: { beginAtZero: true, max: 100 } } }
            });
        }
    },

    update(){
        const state = StateManager.get();
        const nodes = state?.nodes || [];
        const history = state?.convergence_history || [];

        if (this.charts.status) {
            const alive = nodes.filter((node) => String(node.status).toLowerCase() === "alive").length;
            const suspect = nodes.filter((node) => String(node.status).toLowerCase() === "suspect").length;
            const failed = nodes.filter((node) => String(node.status).toLowerCase() === "failed").length;

            this.charts.status.data.datasets[0].data = [alive, suspect, failed];
            this.charts.status.update();
        }

        if (this.charts.convergence) {
            const labels = history.map((_, index) => index + 1);
            this.charts.convergence.data.labels = labels;
            this.charts.convergence.data.datasets[0].data = history;
            this.charts.convergence.update();
        }
    }

};


/* ==========================================================
                    EXPERIMENT MANAGER
==========================================================*/

const ExperimentManager={

    ...BaseManager,

    initialize(){
        this.elements = {
            status: DOM.get("experiment-status"),
            running: DOM.get("experiment-running"),
            elapsed: DOM.get("experiment-elapsed"),
            progress: DOM.get("experiment-progress"),
            timeline: document.querySelectorAll("#experiment-timeline .timeline-step")
        };
    },

    render(){
        this.update();
    },

    update(){
        const state = StateManager.get();
        const experiment = state?.experiment || {};
        const status = experiment.running ? "RUNNING" : (experiment.completed ? "COMPLETED" : "IDLE");

        if (this.elements.status) this.elements.status.textContent = status;
        if (this.elements.running) this.elements.running.textContent = status;
        if (this.elements.elapsed) this.elements.elapsed.textContent = `${experiment.elapsed ?? 0} s`;
        if (this.elements.progress) this.elements.progress.value = experiment.progress ?? 0;

        const elapsed = Number(experiment.elapsed ?? 0);
        const activeExperiment = experiment.running || experiment.completed;
        const reached = [...this.elements.timeline].filter((step) => {
            return activeExperiment && elapsed >= Number(step.dataset.trigger ?? 0);
        });
        const current = reached.at(-1);

        this.elements.timeline.forEach((step) => {
            const circle = step.querySelector(".timeline-circle");
            const isReached = reached.includes(step);
            step.classList.toggle("timeline-complete", isReached);
            step.classList.toggle("timeline-current", step === current && experiment.running);
            if (circle) circle.classList.toggle("active", isReached);
        });
    }

};


/* ==========================================================
                    CONTROL MANAGER
==========================================================*/

const ControlManager={

    ...BaseManager,

    initialize(){
        this.bindControls();
    },

    bindControls(){
        ["latency-slider", "packet-slider", "delay-slider"].forEach((id) => {
            const element = DOM.get(id);
            if (!element) return;
            element.addEventListener("input", () => updateSliderLabels());
        });
    },

    render(){
        updateSliderLabels();
    },

    update(){
        updateSliderLabels();
    }

};


/* ==========================================================
                    NODE MANAGER
==========================================================*/

const NodeManager={

    ...BaseManager,

    container:null,

    cards:new Map(),

    order:[],



    initialize(){

        this.container=DOM.get("cluster-container");

    },



    render(){

        const state=StateManager.get();

        if(!state) return;

        const nodes=state.nodes||[];

        nodes.forEach(node=>this.createCard(node));

        this.update();

    },



    update(){

        const state=StateManager.get();

        if(!state) return;

        const nodes=state.nodes||[];



        const active=new Set();



        nodes.forEach(node=>{

            active.add(node.id);

            if(!this.cards.has(node.id))

                this.createCard(node);

            this.updateCard(node);

        });



        this.cards.forEach((card,id)=>{

            if(active.has(id)) return;

            card.remove();

            this.cards.delete(id);

        });

    },



    createRow(label){

        const row=Helpers.create("div","node-row");



        const left=Helpers.create("span","node-label");

        left.textContent=label;



        const right=Helpers.create("span","node-value");



        row.append(left,right);



        return{

            row,

            value:right

        };

    },



    createCard(node){

        const card=Helpers.create("div","cluster-card");



        const header=Helpers.create("div","cluster-header");



        const title=Helpers.create("h3");

        title.textContent=node.id;



        const badge=Helpers.create("span","status-badge");



        header.append(title,badge);



        const heartbeat=this.createRow("Heartbeat");

        const suspicion=this.createRow("Suspicion");

        const neighbours=this.createRow("Neighbours");

        const lastSeen=this.createRow("Last Seen");



        card.append(

            header,

            heartbeat.row,

            suspicion.row,

            neighbours.row,

            lastSeen.row

        );



        this.container.appendChild(card);



        this.cards.set(

            node.id,

            {

                root:card,

                badge,

                heartbeat:heartbeat.value,

                suspicion:suspicion.value,

                neighbours:neighbours.value,

                lastSeen:lastSeen.value,

                cache:{}

            }

        );

    },



    updateField(element,cache,key,value){

        if(cache[key]===value) return;

        cache[key]=value;

        element.textContent=value;

    },



    updateCard(node){

        const card=this.cards.get(node.id);

        if(!card) return;



        const cache=card.cache;



        const status=(node.status||"unknown").toLowerCase();



        if(cache.status!==status){

            cache.status=status;

            card.badge.textContent=status.toUpperCase();

            card.badge.className="status-badge "+status;

            card.root.dataset.status=status;

        }



        this.updateField(

            card.heartbeat,

            cache,

            "heartbeat",

            node.heartbeat??0

        );



        this.updateField(

            card.suspicion,

            cache,

            "suspicion",

            node.suspicion??0

        );



        this.updateField(

            card.neighbours,

            cache,

            "neighbours",

            Array.isArray(node.neighbours)

                ?node.neighbours.length

                :0

        );



        this.updateField(

            card.lastSeen,

            cache,

            "lastSeen",

            node.last_seen??"-"

        );



        switch(status){

            case "alive":

                card.root.style.borderLeftColor="#38d996";

                break;



            case "suspect":

                card.root.style.borderLeftColor="#ffb020";

                break;



            case "failed":

                card.root.style.borderLeftColor="#ff5c5c";

                break;



            default:

                card.root.style.borderLeftColor="#7d8ca3";

        }

    }

};

/* ==========================================================
                    TOPOLOGY MANAGER
==========================================================*/

const TopologyManager={

    ...BaseManager,

    svg:null,
    width:0,
    height:0,

    edgeLayer:null,
    packetLayer:null,
    nodeLayer:null,
    details:null,

    nodeMap:new Map(),
    edgeMap:new Map(),

    initialize(){

        this.svg=DOM.get("topology-svg");

        if(!this.svg) return;

        const wrapper=this.svg.parentElement;
        const rect=wrapper?.getBoundingClientRect();

        this.width=rect?.width||this.svg.clientWidth||1000;
        this.height=rect?.height||this.svg.clientHeight||620;

        this.svg.setAttribute("viewBox", `0 0 ${this.width} ${this.height}`);
        this.svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
        this.svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        this.svg.style.display="block";

        this.svg.replaceChildren();

        this.edgeLayer=Helpers.svg("g");
        this.packetLayer=Helpers.svg("g");
        this.nodeLayer=Helpers.svg("g");

        this.details=document.createElement("div");
        this.details.className="topology-details";
        this.details.innerHTML="<h3>Select a node</h3><p>Click any node in the topology to inspect its state.</p>";

        this.svg.append(
            this.edgeLayer,
            this.packetLayer,
            this.nodeLayer
        );

        if(wrapper)
            wrapper.appendChild(this.details);

    },

    render(){

        this.update();

    },

    update(){

        const state=StateManager.get();

        if(!state) return;

        const nodes=state.nodes||[];
        const links=state.active_links||[];

        this.layout(nodes);

        nodes.forEach(node=>{

            if(!this.nodeMap.has(node.id))
                this.createNode(node);

            this.updateNode(node);

        });

        this.removeDeadNodes(nodes);

        this.syncEdges(links);

        this.animatePackets(links);

    },

    layout(nodes){

        const safeWidth=Math.max(600,this.width||600);
        const safeHeight=Math.max(400,this.height||400);
        const padding=74;
        const radius=Math.min(
            safeWidth-padding*2,
            safeHeight-padding*2
        )*0.34;

        const cx=safeWidth/2;
        const cy=safeHeight/2;

        nodes.forEach((node,index)=>{

            const count=Math.max(nodes.length,1);
            const angle=(Math.PI*2*index)/count - Math.PI/2;

            node.__x=cx+radius*Math.cos(angle);
            node.__y=cy+radius*Math.sin(angle);

        });

    },

    createNode(node){

        const group=Helpers.svg("g");
        group.classList.add("topology-node");

        const circle=Helpers.svg("circle");
        circle.setAttribute("r",24);
        circle.setAttribute("cx",0);
        circle.setAttribute("cy",0);

        const label=Helpers.svg("text");
        label.textContent=`N${node.id}`;
        label.setAttribute("text-anchor","middle");
        label.setAttribute("dominant-baseline","middle");
        label.setAttribute("fill","#fff");
        label.setAttribute("font-size","13");
        label.setAttribute("font-weight","600");

        group.append(circle,label);

        const title=Helpers.svg("title");
        title.textContent=`Node ${node.id}`;
        group.appendChild(title);

        this.nodeLayer.appendChild(group);

        group.addEventListener("click", () => this.showNodeDetails(node));

        this.nodeMap.set(node.id,{
            group,
            circle,
            label,
            cache:{}
        });

    },

    updateNode(node){

        const obj=this.nodeMap.get(node.id);

        if(!obj) return;

        const x=Number.isFinite(node.__x)?node.__x:(this.width||600)/2;
        const y=Number.isFinite(node.__y)?node.__y:(this.height||400)/2;

        obj.group.setAttribute(
            "transform",
            `translate(${x},${y})`
        );

        obj.group.classList.remove("topology-node-alive", "topology-node-suspect", "topology-node-failed", "topology-node-partitioned");

        switch((node.status||"alive").toLowerCase()){

            case "alive":
                obj.circle.setAttribute("fill","#38d996");
                obj.group.classList.add("topology-node-alive");
                break;

            case "suspect":
                obj.circle.setAttribute("fill","#ffb020");
                obj.group.classList.add("topology-node-suspect");
                break;

            case "failed":
                obj.circle.setAttribute("fill","#ef4444");
                obj.group.classList.add("topology-node-failed");
                break;

            default:
                obj.circle.setAttribute("fill","#94a3b8");

        }

        if (StateManager.get()?.partitioned) {
            const partitionedIds = new Set([0,1,2]);
            if (partitionedIds.has(node.id)) {
                obj.group.classList.add("topology-node-partitioned");
            }
        }

    },

    removeDeadNodes(nodes){

        const ids=new Set(nodes.map(n=>n.id));

        this.nodeMap.forEach((value,id)=>{

            if(ids.has(id)) return;

            value.group.remove();
            this.nodeMap.delete(id);

        });

    },

    key(a,b){

        return [a,b].sort().join("|");

    },

    syncEdges(links){

        const active=new Set();

        links.forEach(link=>{

            const key=this.key(
                link.source,
                link.target
            );

            active.add(key);

            if(!this.edgeMap.has(key)){

                const line=Helpers.svg("line");
                line.classList.add("topology-edge");
                line.setAttribute("stroke", "#64748b");
                line.setAttribute("stroke-width", "2");

                this.edgeLayer.appendChild(line);

                this.edgeMap.set(key,line);

            }

            const edge=this.edgeMap.get(key);

            const a=this.nodeMap.get(link.source);
            const b=this.nodeMap.get(link.target);

            if(!a||!b) return;

            edge.classList.remove("partition");
            if (StateManager.get()?.partitioned) {
                const partitionedIds = new Set([0,1,2]);
                const isPartitioned = partitionedIds.has(link.source) && partitionedIds.has(link.target) === false || partitionedIds.has(link.target) && partitionedIds.has(link.source) === false;
                if (isPartitioned) {
                    edge.classList.add("partition");
                }
            }

            const fromX = a.group.getAttribute("transform")?.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[1] ?? 0;
            const fromY = a.group.getAttribute("transform")?.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[2] ?? 0;
            const toX = b.group.getAttribute("transform")?.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[1] ?? 0;
            const toY = b.group.getAttribute("transform")?.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[2] ?? 0;

            edge.setAttribute("x1", fromX);
            edge.setAttribute("y1", fromY);
            edge.setAttribute("x2", toX);
            edge.setAttribute("y2", toY);

        });

        this.edgeMap.forEach((edge,key)=>{

            if(active.has(key)) return;

            edge.remove();
            this.edgeMap.delete(key);

        });

    },

    showNodeDetails(node){
        if (!this.details) return;
        const membership = node.membership_table || {};
        const entries = Object.entries(membership).slice(0, 4);
        this.details.innerHTML = `
            <h3>Node ${node.id}</h3>
            <p><strong>Status:</strong> ${node.status}</p>
            <p><strong>Heartbeat:</strong> ${node.heartbeat ?? 0}</p>
            <p><strong>Latency:</strong> ${node.latency ?? 0} ms</p>
            <p><strong>Packet loss:</strong> ${((node.packet_loss ?? 0) * 100).toFixed(1)}%</p>
            <ul>${entries.map(([id, data]) => `<li>${id}: ${data.status}</li>`).join("")}</ul>
        `;
    },

    animatePackets(links){

        this.packetLayer.replaceChildren();

        links.forEach(link=>{

            const from=this.nodeMap.get(link.source);
            const to=this.nodeMap.get(link.target);

            if(!from||!to) return;

            const packet=Helpers.svg("circle");

            packet.setAttribute("r","4");
            packet.setAttribute("fill","#66e0ff");

            const fromTransform = from.group.getAttribute("transform") || "translate(0,0)";
            const toTransform = to.group.getAttribute("transform") || "translate(0,0)";

            const fromX = fromTransform.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[1] ?? 0;
            const fromY = fromTransform.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[2] ?? 0;
            const toX = toTransform.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[1] ?? 0;
            const toY = toTransform.match(/translate\(([-0-9.]+),([-0-9.]+)\)/)?.[2] ?? 0;

            const animateX=document.createElementNS(
                "http://www.w3.org/2000/svg",
                "animate"
            );

            animateX.setAttribute("attributeName","cx");
            animateX.setAttribute("dur","1s");
            animateX.setAttribute("repeatCount","1");
            animateX.setAttribute("from", fromX);
            animateX.setAttribute("to", toX);

            const animateY=document.createElementNS(
                "http://www.w3.org/2000/svg",
                "animate"
            );

            animateY.setAttribute("attributeName","cy");
            animateY.setAttribute("dur","1s");
            animateY.setAttribute("repeatCount","1");
            animateY.setAttribute("from", fromY);
            animateY.setAttribute("to", toY);

            packet.append(
                animateX,
                animateY
            );

            this.packetLayer.appendChild(packet);

        });

    }

};



/* ==========================================================
                GLOBAL CONTROL FUNCTIONS
==========================================================*/

async function injectFailure(){
    await runAction("Failure injected", () => APIManager.get("/fail"));
}

async function recoverNode(){
    await runAction("Node recovery requested", () => APIManager.get("/recover"));
}

async function partitionNetwork(){
    await runAction("Network partition enabled", () => APIManager.get("/partition"));
}

async function healNetwork(){
    await runAction("Network partition healed", () => APIManager.get("/heal"));
}

async function applyStress(){

    const payload = {
        latency:Number(DOM.get("latency-slider").value),
        packet_loss:Number(DOM.get("packet-slider").value) / 100,
        delay:Number(DOM.get("delay-slider").value)
    };

    await runAction("Network stress configuration applied", () => APIManager.post("/stress", payload));

}

async function resetCluster(){
    await runAction("Cluster reset", () => APIManager.post("/reset", {}));
}

async function applyScenario(name){
    await runAction(`${name[0].toUpperCase()}${name.slice(1)} scenario applied`, () => APIManager.post(`/scenario/${name}`, {}));
}

async function startExperiment(){
    await runAction("Experiment started", () => APIManager.get("/experiment/start"));
}

async function stopExperiment(){
    await runAction("Experiment stopped", () => APIManager.get("/experiment/stop"));
}

function showActionFeedback(message, isError = false){
    let feedback = document.getElementById("action-feedback");
    if (!feedback) {
        feedback = document.createElement("div");
        feedback.id = "action-feedback";
        feedback.setAttribute("role", "status");
        document.body.appendChild(feedback);
    }

    feedback.textContent = message;
    feedback.className = isError ? "action-feedback error" : "action-feedback";
    clearTimeout(showActionFeedback.timer);
    showActionFeedback.timer = setTimeout(() => feedback.classList.add("hidden"), 3000);
}

async function runAction(successMessage, request){
    try {
        await request();
        await Dashboard.update();
        showActionFeedback(successMessage);
    } catch (error) {
        console.error(error);
        showActionFeedback("Action could not be completed. Is the server running?", true);
    }
}

document.addEventListener("DOMContentLoaded", () => {

    Dashboard.start();

});
