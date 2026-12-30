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
    this.startHandTracking();
  },

  onHide() {
    this.stopSand();
    this.stopHandTracking();
  },

  onUnload() {
    this.stopSand();
    this.stopHandTracking();
  },

  createParticles(width, height) {
    const colors = ['#d98529', '#f1c15b', '#ffd36f', '#fff4d8'];
    const spreadX = width * 0.46;
    const spreadY = height * 0.36;
    const particles = [];

    for (let i = 0; i < 800; i++) {
      particles.push({
        offsetX: (Math.random() * 2 - 1) * spreadX,
        offsetY: (Math.random() * 2 - 1) * spreadY,
        radius: 0.8 + Math.random() * 1.0,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.25 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2
      });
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
    const centerY = height * 0.475;
    const time = Date.now() / 1000;

    // 自动缩放
    //const scale = 0.7 + Math.sin(time * 1.4) * 0.3;

    const session = this.handSession;
    if(session && session.state === 1) {
      session.getVKFrame(320,320);
    }
    const previouScale = this.sandScale || 1;
    const targetSandScale = this.targetSandScale || 1;
    const scale = previouScale + (targetSandScale - previouScale) * 0.2;
    this.sandScale = scale;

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

  },
  startHandTracking() {
    if(this.handSession || typeof wx.createVKSession != 'function') {
      return;
    }
    const session = wx.createVKSession({
      track: {hand:{mode:1}}
    });

    this.handSession = session;

    // 短暂丢失手部时，保留最后一次有效的收放比例。
    session.on('updateAnchors', (anchors) => {
      const points = anchors[0]?.points;
      if (!points || points.length < 18) {
        return;
      }

      const thumb = points[4];
      const index = points[8];
      const pinchDistance = Math.hypot(thumb.x - index.x, thumb.y - index.y);
      const palmWidth = Math.hypot(points[5].x - points[17].x, points[5].y - points[17].y);
      const ratio = pinchDistance / palmWidth;
      const minScale = 0.2;
      if (!Number.isFinite(ratio)) {
        return;
      }

      // 捏紧后留一点余量，防止指尖坐标轻微抖动就散开。
      if (this.targetSandScale === minScale && ratio < 0.25) {
        return;
      }

      const openness = Math.max(0, Math.min(1, (ratio - 0.15) / 0.6));
      this.targetSandScale = minScale + openness * (1 - minScale);
    });

    session.start((status) => {
      if(this.handSession != session) {
        return;
      }
      if(status) {
        console.warn('手部检测启动失败',status);
        this.stopHandTracking();
        return;
      }

      const config = session.config;
      // 前置镜头
      config.cameraPosition = 1;
      session.config = config;
    })
  },

  stopHandTracking() {
    if(this.handSession) {
      this.handSession.destroy();
      this.handSession = null;
    }
    this.targetSandScale = 1;
  }

});
