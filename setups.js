"use strict";
(() => {
  const drive=(left,right)=>{
    const side=(speed,ena,a,b)=>`  digitalWrite(${a}, ${speed>=0?"HIGH":"LOW"});
  digitalWrite(${b}, ${speed<0?"HIGH":"LOW"});
  analogWrite(${ena}, ${Math.abs(speed)});`;
    return side(left,5,7,8)+"\n"+side(right,6,9,10);
  };
  const setup=`void setup() {
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(9, OUTPUT);
  pinMode(10, OUTPUT);
}`;
  const ultrasonic=`  digitalWrite(11, LOW);
  delayMicroseconds(2);
  digitalWrite(11, HIGH);
  delayMicroseconds(10);
  digitalWrite(11, LOW);
  long duration = pulseIn(12, HIGH, 25000);
  int cm = duration / 58;`;
  const turn=`  if (millis() < turnUntil) {
${drive(170,-170)}
  } else {
${drive(170,170)}
  }`;
  const signedDrive=`  if (left >= 0) {
    digitalWrite(7, HIGH);
    digitalWrite(8, LOW);
    analogWrite(5, left);
  } else {
    digitalWrite(7, LOW);
    digitalWrite(8, HIGH);
    analogWrite(5, 0 - left);
  }
  if (right >= 0) {
    digitalWrite(9, HIGH);
    digitalWrite(10, LOW);
    analogWrite(6, right);
  } else {
    digitalWrite(9, LOW);
    digitalWrite(10, HIGH);
    analogWrite(6, 0 - right);
  }`;
  window.setupSketch=profile=>{
    if(profile==="drv"||profile==="l9110")return `// Çift girişli motor sürücüsü · PWM sürüş örneği
// Sol kanal: D5/D9, sağ kanal: D6/D10
${setup}

void loop() {
  int phase = millis() % 4000;
  int left = 150;
  int right = 150;
  if (phase >= 2000 && phase < 3000) right = -150;
  if (phase >= 3000) { left = -150; right = -150; }
  if (left >= 0) { analogWrite(5, left); analogWrite(9, 0); }
  else { analogWrite(5, 0); analogWrite(9, 0 - left); }
  if (right >= 0) { analogWrite(6, right); analogWrite(10, 0); }
  else { analogWrite(6, 0); analogWrite(10, 0 - right); }
  delay(20);
}`;
    if(profile==="line8"){
      const reads=Array.from({length:8},(_,i)=>`  long s${i} = 1023 - analogRead(A${i});`).join("\n");
      const weights=[-3500,-2500,-1500,-500,500,1500,2500,3500];
      const total=weights.map((_,i)=>"s"+i).join(" + ");
      const weighted=weights.map((w,i)=>`${w} * s${i}`).join(" + ");
      return `// Sekiz analog sensörle çizgi takibi · PD kontrolü
// Arduino Nano A0–A7. Siyah çizgide analog değer düşer.
long previousError = 0;
int searchDirection = 1;
int baseSpeed = 145;
int kp = 50;
int kd = 22;
${setup}

void loop() {
${reads}
  long total = ${total};
  int left = 0;
  int right = 0;
  if (total < 150) {
    left = 85 * searchDirection;
    right = 0 - left;
  } else {
    long error = (${weighted}) / total;
    long correction = (kp * error + kd * (error - previousError)) / 1000;
    left = constrain(baseSpeed + correction, 55, 220);
    right = constrain(baseSpeed - correction, 55, 220);
    if (error > 0) searchDirection = 1;
    if (error < 0) searchDirection = -1;
    previousError = error;
  }
${signedDrive}
  delay(15);
}`;
    }
    if(profile==="maze")return `// Labirent robotu · sol duvarı takip et
// Ön HC-SR04: D11/D12, sol HC-SR04: D2/D3
// Siyah hedef şeridi: orta çizgi sensörü D13
long until = 0;
int phase = 0;
int finished = 0;
${setup.replace("\n}", "\n  pinMode(11, OUTPUT);\n  pinMode(12, INPUT);\n  pinMode(2, OUTPUT);\n  pinMode(3, INPUT);\n  pinMode(13, INPUT);\n}")}

void loop() {
  digitalWrite(11, HIGH);
  delayMicroseconds(10);
  digitalWrite(11, LOW);
  long front = pulseIn(12, HIGH, 25000) / 58;
  digitalWrite(2, HIGH);
  delayMicroseconds(10);
  digitalWrite(2, LOW);
  long leftCm = pulseIn(3, HIGH, 25000) / 58;
  if (digitalRead(13) == LOW) finished = 1;
  if (phase != 0 && millis() >= until) {
    if (phase == 1) {
      phase = 3;
      until = millis() + 1510;
    } else {
      phase = 0;
    }
  }
  if (phase == 0 && finished == 0) {
    if (leftCm > 40) {
      phase = 1;
      until = millis() + 536;
    } else if (front <= 40) {
      phase = 2;
      until = millis() + 536;
    } else {
      phase = 3;
      until = millis() + 1510;
    }
  }
  if (phase == 3 && front <= 10 && finished == 0) {
    phase = 2;
    until = millis() + 536;
  }
  int l = 150;
  int r = 150;
  if (phase == 1) {
    l = -170;
    r = 170;
  } else if (phase == 2) {
    l = 170;
    r = -170;
  }
  if (finished == 1) {
    l = 0;
    r = 0;
  }
  int left = l;
  int right = r;
${signedDrive}
  delay(20);
}`;
    if(profile==="distance")return `// HC-SR04 ile duvar algılama
long turnUntil = 0;
 ${setup.replace("\n}", "\n  pinMode(11, OUTPUT);\n  pinMode(12, INPUT);\n}")}

void loop() {
${ultrasonic}
  if (cm > 0 && cm < 32 && millis() >= turnUntil) {
    turnUntil = millis() + 550;
  }
${turn}
  delay(30);
}`;
    if(profile==="bumper")return `// Temas sensörüyle duvara çarpınca dön
long turnUntil = 0;
${setup.replace("\n}", "\n  pinMode(2, INPUT_PULLUP);\n}")}

void loop() {
  if (digitalRead(2) == LOW && millis() >= turnUntil) {
    turnUntil = millis() + 700;
  }
${turn}
  delay(20);
}`;
    if(profile==="line5")return `// Beş analog sensörle çizgi takibi · PD kontrolü
// A0 soldaki, A4 sağdaki sensör. Siyah çizgide değer düşer.
long previousError = 0;
int searchDirection = 1;
int baseSpeed = 145;
int kp = 50;
int kd = 22;
${setup.replace("\n}", "\n  pinMode(A0, INPUT);\n  pinMode(A1, INPUT);\n  pinMode(A2, INPUT);\n  pinMode(A3, INPUT);\n  pinMode(A4, INPUT);\n}")}

void loop() {
  long a = 1023 - analogRead(A0);
  long b = 1023 - analogRead(A1);
  long c = 1023 - analogRead(A2);
  long d = 1023 - analogRead(A3);
  long e = 1023 - analogRead(A4);
  long total = a + b + c + d + e;
  int left = 0;
  int right = 0;
  if (total < 150) {
    left = 85 * searchDirection;
    right = 0 - left;
  } else {
    long error = (0 - 2000 * a - 1000 * b + 1000 * d + 2000 * e) / total;
    long correction = (kp * error + kd * (error - previousError)) / 1000;
    left = constrain(baseSpeed + correction, 55, 220);
    right = constrain(baseSpeed - correction, 55, 220);
    if (error > 0) searchDirection = 1;
    if (error < 0) searchDirection = -1;
    previousError = error;
  }
${signedDrive}
  delay(15);
}`;
    if(profile==="line")return `// Üç sensörlü çizgi takibi · PD kontrolü
int previousError = 0;
int searchDirection = 1;
int baseSpeed = 145;
int kp = 55;
int kd = 28;
int searchSpeed = 85;
${setup.replace("\n}", "\n  pinMode(2, INPUT);\n  pinMode(3, INPUT);\n  pinMode(4, INPUT);\n}")}

void loop() {
  int l = digitalRead(2);
  int c = digitalRead(3);
  int r = digitalRead(4);
  int left = 0;
  int right = 0;
  if (l == HIGH && c == HIGH && r == HIGH) {
    left = searchSpeed * searchDirection;
    right = 0 - left;
  } else {
    int error = (r == LOW) - (l == LOW);
    int correction = kp * error + kd * (error - previousError);
    left = constrain(baseSpeed + correction, 55, 220);
    right = constrain(baseSpeed - correction, 55, 220);
    if (error > 0) searchDirection = 1;
    if (error < 0) searchDirection = -1;
    previousError = error;
  }
${signedDrive}
  delay(15);
}`;
    if(profile==="sumo")return `// Sınırdan geri çekil, dön ve rakibe yönel
// A0 yakınlık sensörü, D11/D12 ultrasonik sensör
long escapeUntil = 0;
long turnUntil = 0;
int attackSpeed = 185;
int scanSpeed = 115;
int reverseSpeed = 180;
int turnSpeed = 160;
int escapeMs = 550;
int turnMs = 600;
${setup.replace("\n}", "\n  pinMode(2, INPUT);\n  pinMode(4, INPUT);\n  pinMode(11, OUTPUT);\n  pinMode(12, INPUT);\n  pinMode(A0, INPUT);\n}")}

void loop() {
  if (millis() >= turnUntil && (digitalRead(2) == HIGH || digitalRead(4) == HIGH)) {
    escapeUntil = millis() + escapeMs;
    turnUntil = escapeUntil + turnMs;
  }
${ultrasonic}
  int proximity = analogRead(A0);
  int left = 0;
  int right = 0;
  if (millis() < escapeUntil) {
    left = -reverseSpeed;
    right = -reverseSpeed;
  } else if (millis() < turnUntil) {
    left = turnSpeed;
    right = -turnSpeed;
  } else if ((cm > 0 && cm < 180) || proximity > 300) {
    left = attackSpeed;
    right = attackSpeed;
  } else {
    left = scanSpeed;
    right = -scanSpeed;
  }
${signedDrive}
  delay(20);
}`;
    return null;
  };
})();

