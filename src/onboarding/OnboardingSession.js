const Entity = require("../entity");
const Packet = require("../packet");
const Vec2 = require("../modules/Vec2");
const IntroStep = require("./steps/IntroStep");
const CollectMassStep = require("./steps/CollectMassStep");
const EatBotStep = require("./steps/EatBotStep");
const VirusStep = require("./steps/VirusStep");
const CompletionStep = require("./steps/CompletionStep");

class OnboardingSession {
    constructor(server, player, manager) {
        this.server = server;
        this.player = player;
        this.manager = manager;
        this.currentStep = null;
        this.finished = false;
        this.guideFoods = [];
        this.tutorialBot = null;
        this.targetVirus = null;
    }
    start() {
        const completion = new CompletionStep(this, null);
        const virus = new VirusStep(this, completion);
        const eatBot = new EatBotStep(this, virus);
        const collectMass = new CollectMassStep(this, this.server.config.onboardingTargetMass || 40, eatBot);
        const intro = new IntroStep(this, collectMass);
        this.setStep(intro);
    }
    setStep(step) {
        this.currentStep = step;
        if (!this.currentStep) {
            this.finish();
            return;
        }
        this.currentStep.enter();
    }
    handle(event) {
        if (!this.currentStep || this.finished) return;
        this.currentStep.handle(event);
    }
    acknowledge() {
        if (!this.currentStep || this.finished) return;
        this.currentStep.acknowledge();
    }
    isBlocking() {
        return !!(this.currentStep && this.currentStep.awaitingAck);
    }
    setPlayerLocked(locked) {
        this.player.onboardingLocked = locked;
    }
    sendUiState(payload) {
        if (!this.player || !this.player.socket || !this.player.socket.client) return;
        this.player.socket.client.sendPacket(new Packet.OnboardingState(payload));
    }
    createModalState(title, message, focus, extra = {}) {
        return Object.assign({
            action: "modal",
            title,
            message,
            ackRequired: true,
            buttonLabel: "OK",
            focus: focus || {}
        }, extra);
    }
    createObjectiveState(title, message, focus, extra = {}) {
        return Object.assign({
            action: "objective",
            title,
            message,
            ackRequired: false,
            focus: focus || {}
        }, extra);
    }
    getPlayerCells() {
        return this.player.cells.filter(cell => cell && !cell.isRemoved);
    }
    getPlayerCenter() {
        const playerCells = this.getPlayerCells();
        if (!playerCells.length) return this.player.centerPos.clone();
        const total = playerCells.reduce((sum, cell) => sum.add(cell.position), new Vec2(0, 0));
        return total.divide(playerCells.length);
    }
    clampToBorder(position, padding = 100) {
        position.x = Math.max(this.server.border.minx + padding, Math.min(this.server.border.maxx - padding, position.x));
        position.y = Math.max(this.server.border.miny + padding, Math.min(this.server.border.maxy - padding, position.y));
        return position;
    }
    isPositionFree(position, radius) {
        for (const cell of this.getPlayerCells()) {
            const distance = cell.position.difference(position).dist();
            if (distance < cell.radius + radius + 60) return false;
        }
        return true;
    }
    findNearbyPosition(distance, startAngle = 0, padding = 140) {
        const center = this.getPlayerCenter();
        for (let index = 0; index < 8; index++) {
            const angle = startAngle + index * (Math.PI / 4);
            const pos = center.sum(Vec2.fromAngle(angle).multiply(distance));
            this.clampToBorder(pos, padding);
            if (this.isPositionFree(pos, padding * 0.65)) return pos;
        }
        return this.clampToBorder(center.sum(new Vec2(distance, 0)), padding);
    }
    clearGuideFoods() {
        while (this.guideFoods.length) {
            const food = this.guideFoods.pop();
            if (!food || food.isRemoved) continue;
            this.server.removeNode(food);
        }
    }
    spawnFoodRing(count, radius) {
        const center = this.getPlayerCenter();
        for (let index = 0; index < count; index++) {
            const angle = (Math.PI * 2 * index) / count;
            const distance = radius + (index % 2) * 40;
            const pos = this.clampToBorder(center.sum(Vec2.fromAngle(angle).multiply(distance)), 70);
            const food = new Entity.Food(this.server, null, pos, this.server.config.foodMinSize);
            food.overrideReuse = true;
            food.color = this.server.getRandomColor();
            this.server.addNode(food);
            this.guideFoods.push(food);
        }
    }
    ensureBot() {
        if (this.tutorialBot && this.tutorialBot.socket && this.tutorialBot.socket.isConnected && this.tutorialBot.cells.length) {
            return this.tutorialBot;
        }
        const anchor = this.findNearbyPosition(340, 0.15, 150);
        this.tutorialBot = this.server.bots.addOnboardingBot({
            anchor,
            name: "Tutor Bot",
            ownerPlayerId: this.player.pID,
            spawnSize: 28
        });
        return this.tutorialBot;
    }
    releaseBot() {
        if (!this.tutorialBot) return;
        while (this.tutorialBot.cells && this.tutorialBot.cells.length) {
            this.server.removeNode(this.tutorialBot.cells[0]);
        }
        if (this.tutorialBot.socket && this.tutorialBot.socket.isConnected) {
            this.tutorialBot.socket.close();
        }
        this.tutorialBot = null;
    }
    detachBot() {
        this.tutorialBot = null;
    }
    ensureVirus() {
        if (this.targetVirus && !this.targetVirus.isRemoved) return this.targetVirus;
        const position = this.findNearbyPosition(280, -0.6, 120);
        const virus = new Entity.Virus(this.server, null, position, 48);
        virus.setSize(48);
        this.server.addNode(virus);
        this.targetVirus = virus;
        return virus;
    }
    removeVirus() {
        if (!this.targetVirus || this.targetVirus.isRemoved) {
            this.targetVirus = null;
            return;
        }
        this.server.removeNode(this.targetVirus);
        this.targetVirus = null;
    }
    detachVirus() {
        this.targetVirus = null;
    }
    getBotCellId() {
        return this.tutorialBot && this.tutorialBot.cells.length ? this.tutorialBot.cells[0].nodeId : 0;
    }
    getVirusCellId() {
        return this.targetVirus && !this.targetVirus.isRemoved ? this.targetVirus.nodeId : 0;
    }
    finish() {
        if (this.finished) return;
        this.finished = true;
        this.player.wantsOnboarding = false;
        this.player.onboardingLocked = false;
        this.clearGuideFoods();
        this.releaseBot();
        this.removeVirus();
        this.sendUiState({ action: "hide" });
        this.manager.removeSession(this.player.pID);
    }
    dispose() {
        this.finish();
    }
}

module.exports = OnboardingSession;
