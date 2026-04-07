"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdivinanzasLogic = void 0;
class AdivinanzasLogic {
    static getAdivinanzaForLevel(level, round) {
        const levelAdivinanzas = this.adivinanzas[level];
        if (!levelAdivinanzas)
            return null;
        return levelAdivinanzas[round % levelAdivinanzas.length];
    }
    static validateAnswer(userAnswer, correctAnswer) {
        // Normalizar respuestas (quitar acentos, mayúsculas, espacios extras)
        const normalizedUser = userAnswer
            .toLowerCase()
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        const normalizedCorrect = correctAnswer
            .toLowerCase()
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        // Permitir múltiples respuestas válidas
        const validAnswers = [normalizedCorrect];
        // Añadir sinónimos comunes
        if (normalizedCorrect === "plátano")
            validAnswers.push("banana", "guineo", "cambur");
        if (normalizedCorrect === "pera")
            validAnswers.push("fruta pera");
        if (normalizedCorrect === "reloj")
            validAnswers.push("cronometro", "despertador");
        if (normalizedCorrect === "nube")
            validAnswers.push("nublado", "nubarro");
        if (normalizedCorrect === "toalla")
            validAnswers.push("toallon", "paño");
        if (normalizedCorrect === "árbol")
            validAnswers.push("arbol", "arboleda");
        if (normalizedCorrect === "tormenta")
            validAnswers.push("tempestad", "huracan");
        if (normalizedCorrect === "deuda")
            validAnswers.push("adeudo", "obligacion");
        return validAnswers.includes(normalizedUser);
    }
    static getHint(question) {
        const adivinanza = Object.values(this.adivinanzas)
            .flat()
            .find(a => a.pregunta === question);
        return adivinanza?.pista || "Pista: ¡Piénsalo un poco más!";
    }
    static calculateDamage(answer, correctAnswer, baseDamage) {
        return this.validateAnswer(answer, correctAnswer) ? baseDamage : 0;
    }
    static getTimePerRound() {
        return 30; // 30 segundos para adivinar y hacer daño
    }
    static getAnswerTime() {
        return 30; // 30 segundos para responder
    }
}
exports.AdivinanzasLogic = AdivinanzasLogic;
AdivinanzasLogic.adivinanzas = {
    1: [
        {
            pregunta: "Oro parece, plata no es. ¿Qué es?",
            respuesta: "plátano",
            pista: "Es una fruta amarilla",
            damage: 10
        },
        {
            pregunta: "Blanca por dentro, verde por fuera. Si no lo sabes, espera. ¿Qué es?",
            respuesta: "pera",
            pista: "Es una fruta con forma de campana",
            damage: 15
        },
        {
            pregunta: "Tiene cabeza de ratón, pero no es ratón; tiene alas de murciélago, pero no es murciélago. ¿Qué es?",
            respuesta: "murciélago",
            pista: "Es un animal que vuela de noche",
            damage: 20
        },
    ],
    2: [
        {
            pregunta: "¿Qué cosa es que cuanto más grande es, menos se ve?",
            respuesta: "oscuridad",
            pista: "Cuando no hay luz",
            damage: 15
        },
        {
            pregunta: "Tengo agujas y no sé coser, tengo números y no sé leer. ¿Qué soy?",
            respuesta: "reloj",
            pista: "Marca el tiempo",
            damage: 20
        },
        {
            pregunta: "Vuelo sin alas, lloro sin ojos. ¿Qué soy?",
            respuesta: "nube",
            pista: "Está en el cielo y trae lluvia",
            damage: 25
        },
    ],
    3: [
        {
            pregunta: "¿Qué es lo que se moja mientras más se seca?",
            respuesta: "toalla",
            pista: "Se usa después de bañarse",
            damage: 25
        },
        {
            pregunta: "Entra en el agua y no se moja, entra en el fuego y no se quema. ¿Qué es?",
            respuesta: "sombra",
            pista: "Siempre te sigue",
            damage: 30
        },
        {
            pregunta: "¿Qué tiene dientes pero no come, y tiene cabeza pero no piensa?",
            respuesta: "ajo",
            pista: "Se usa en la cocina",
            damage: 35
        },
    ],
    4: [
        {
            pregunta: "Llevo a todos mis hijos a cuestas, pero ellos no me dejan descansar. ¿Qué soy?",
            respuesta: "árbol",
            pista: "Tiene frutos",
            damage: 30
        },
        {
            pregunta: "¿Qué tiene un ojo y no puede ver, tiene agua y no puede beber?",
            respuesta: "tormenta",
            pista: "Fenómeno meteorológico",
            damage: 35
        },
        {
            pregunta: "En la punta del palo, en la punta del hilo, en el bolsillo y en el anillo. ¿Qué es?",
            respuesta: "oro",
            pista: "Metal precioso",
            damage: 40
        },
    ],
    5: [
        {
            pregunta: "Cuanto más te doy, más tienes. ¿Qué es?",
            respuesta: "deuda",
            pista: "Algo que debes pagar",
            damage: 40
        },
        {
            pregunta: "Estoy en el monte y en el llano, pero no tengo piernas para caminar. ¿Qué soy?",
            respuesta: "camino",
            pista: "Por donde se transita",
            damage: 45
        },
        {
            pregunta: "¿Qué es lo que siempre está llegando pero nunca llega?",
            respuesta: "mañana",
            pista: "El futuro próximo",
            damage: 50
        },
    ],
};
//# sourceMappingURL=AdivinanzasLogic.js.map