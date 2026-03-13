const OnboardingStep = require("../OnboardingStep");
const EventType = require("../OnboardingEventType");

class CompletionStep extends OnboardingStep {
    prepareScene() {
        this.session.clearGuideFoods();
        this.session.releaseBot();
        this.session.removeVirus();
    }
    buildBlockingState() {
        return this.session.createModalState(
            "Tutoriel termine",
            "Tu as vu les bases: te reperer, grossir, attaquer avec Espace et utiliser un virus.",
            { player: true }
        );
    }
    handle(event) {
        if (event.type === EventType.SPAWN) this.onSpawn();
    }
    afterAcknowledge() {
        this.session.finish();
    }
}

module.exports = CompletionStep;
