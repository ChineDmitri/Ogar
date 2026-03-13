const BinaryWriter = require("./BinaryWriter");

class OnboardingState {
    constructor(payload) {
        this.payload = payload || {};
    }
    build() {
        const writer = new BinaryWriter();
        writer.writeUInt8(0x71);
        writer.writeStringZeroUtf8(JSON.stringify(this.payload));
        return writer.toBuffer();
    }
}

module.exports = OnboardingState;
