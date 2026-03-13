const BotPlayer = require("./BotPlayer");
const Vec2 = require("../modules/Vec2");

class OnboardingBotPlayer extends BotPlayer {
    constructor(server, socket, options = {}) {
        super(server, socket);
        this.isOnboardingBot = true;
        this.ownerPlayerId = options.ownerPlayerId || 0;
        this.anchor = (options.anchor || new Vec2(0, 0)).clone();
        this.currentWaypoint = 0;
        this.waypoints = this.createWaypoints(options.radius || 220);
        this.spawnmass = options.spawnSize || 28;
    }
    createWaypoints(radius) {
        return [
            this.anchor.sum(new Vec2(radius, 0)),
            this.anchor.sum(new Vec2(radius * 0.35, radius * 0.5)),
            this.anchor.sum(new Vec2(-radius * 0.35, radius * 0.35)),
            this.anchor.sum(new Vec2(-radius, -radius * 0.15)),
            this.anchor.sum(new Vec2(0, -radius * 0.55))
        ];
    }
    updateAnchor(anchor) {
        this.anchor.assign(anchor);
        this.waypoints = this.createWaypoints(220);
        this.currentWaypoint = 0;
    }
    checkConnection() {
        if (!this.cells.length) {
            this.socket.close();
        }
    }
    sendUpdate() {
        const cell = this.largest(this.cells);
        if (!cell) return;
        if (this.server.onboardingManager && this.server.onboardingManager.isPlayerBlocked(this.ownerPlayerId)) {
            this.mouse.assign(cell.position);
            return;
        }
        const target = this.waypoints[this.currentWaypoint];
        if (!target) return;
        const delta = target.difference(cell.position);
        if (delta.dist() < 60) {
            this.currentWaypoint = (this.currentWaypoint + 1) % this.waypoints.length;
        }
        this.mouse.assign(this.waypoints[this.currentWaypoint]);
    }
}

module.exports = OnboardingBotPlayer;
