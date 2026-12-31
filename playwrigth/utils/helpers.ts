export class Helpers {

  async waitForSeconds(seconds: number) {
    await new Promise(resolve =>
      setTimeout(resolve, seconds * 1000)
    );
  }

  generateRandomEmail() {
    return `user${Date.now()}@gmail.com`;
  }

  async printMessage(message: string) {
    console.log(message);
  }

   radomNumbers(){
    return Math.floor(Math.random() * 1000);
  }
}