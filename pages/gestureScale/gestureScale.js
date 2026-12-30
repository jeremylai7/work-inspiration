Page({
  onReady() {
    wx.createSelectorQuery()
      .select("#sandCanvas")
      .fields({node:true,size:true})
      .exec(([result]) =>{
        if(!result || !result.node || !result.width || !result.height) {
          return;
        }
        const {node:canvas,width,height} = result;
        const dpr = wx.getWindowInfo().pixelRatio;
        // 按设备比例设置画布
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr,dpr);
        this.sandScene = {
          ctx,width,height,particles:this.createParticles(width,height)
        };

        this.startSand();
      });
  },
  onShow() {
    this.startSand();
  },

  onHide() {
    this.stopSand();
  },

  onUnload() {
    this.stopSand();
  },
  createParticles(width,height) {
    const colors = ['#d98529', '#f1c15b', '#ffd36f', '#fff4d8'];
    const spreadX = width * 0.38;
    const spreadY = Math.min(height * 0.22,width * 0.32);
    const particles = [];
    for(let i = 0;i < 360;i++) {
      // 随机选一个方向和距离，让颗粒向中心聚集
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.pow(Math.random(),0.7);
      particles.push({
        offsetX: Math.cos(angle) * distance * spreadX,
        offsetY: Math.sin(angle) * distance * spreadY,
        radius: 0.8 + Math.random() * 1.0,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.25 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2
      })
    }
    return particles;
  },
  startSand() {
    if(!this.sandScene || this.sandTimer != null) {
      return;
    }
    this.drawSand();
    this.sandTimer = setInterval(() =>{
      this.drawSand();
    },33)  
  },

  stopSand() {
    clearInterval(this.sandTimer);
    this.sandTimer = null;
  },


  drawSand() {
    const {ctx,width,height,particles} = this.sandScene;
    const centerX = width / 2;
    const centerY = height * 0.45;
    const time = Date.now() / 1000;

    const scale = 0.7 + Math.sin(time * 1.4) * 0.3;

    ctx.clearRect(0,0,width,height);

    for (const particle of particles) {
      const driftX = Math.sin(time * 0.8 + particle.phase) * 4;
      const driftY = Math.cos(time * 1.1 + particle.phase) * 6;
      const x = centerX + particle.offsetX * scale + driftX;
      const y = centerY + particle.offsetY * scale + driftY;
      
      ctx.fillStyle = particle.color;
      ctx.globalAlpha = particle.alpha;

      ctx.beginPath();
      ctx.arc(x,y,particle.radius,0,Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

  }
});
