const OnboardingStep = require("../OnboardingStep");
const EventType = require("../OnboardingEventType");

class IntroStep extends OnboardingStep {
    buildBlockingState() {
        return this.session.createModalState(
            "Bienvenue",
            "Cette petite cellule, c'est toi. Valide pour commencer le tutoriel.",
            { player: true }
        );
    }
    handle(event) {
        if (event.type === EventType.SPAWN) this.onSpawn();
    }
}

module.exports = IntroStep;
