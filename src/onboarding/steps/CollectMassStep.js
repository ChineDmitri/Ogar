const OnboardingStep = require("../OnboardingStep");
const EventType = require("../OnboardingEventType");

class CollectMassStep extends OnboardingStep {
    constructor(session, targetMass, next = null) {
        super(session, next);
        this.targetMass = targetMass;
    }
    prepareScene() {
        this.session.clearGuideFoods();
        this.session.releaseBot();
        this.session.removeVirus();
        this.session.spawnFoodRing(16, 220);
    }
    buildBlockingState() {
        return this.session.createModalState(
            "Accumuler de la masse",
            `Mange les petites pastilles colorees pour atteindre ${this.targetMass} de masse.`,
            { player: true }
        );
    }
    buildObjectiveState() {
        return this.session.createObjectiveState(
            "Objectif",
            `Fais grossir ta cellule jusqu'a ${this.targetMass} de masse.`,
            { player: true }
        );
    }
    handle(event) {
        if (event.type === EventType.SPAWN) {
            this.onSpawn();
            return;
        }
        if (!this.active || event.type !== EventType.MASS) return;
        if (event.totalMass >= this.targetMass) this.complete();
    }
}

module.exports = CollectMassStep;
