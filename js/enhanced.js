// enhanced.js - Additional UI enhancements

class UIEnhancer {
    static init() {
        // Add parallax effect
        this.initParallax();
        
        // Add typing effect
        this.initTypingEffect();
        
        // Add hover effects
        this.initHoverEffects();
        
        // Add page transitions
        this.initPageTransitions();
    }
    
    static initParallax() {
        const hero = document.querySelector('.hero');
        if (!hero) return;
        
        window.addEventListener('scroll', () => {
            const scrolled = window.pageYOffset;
            const rate = scrolled * -0.5;
            hero.style.transform = `translate3d(0px, ${rate}px, 0px)`;
        });
    }
    
    static initTypingEffect() {
        const heroTitle = document.querySelector('.hero-content h2');
        if (!heroTitle) return;
        
        const text = heroTitle.textContent;
        heroTitle.classList.add('typewriter');
        heroTitle.style.width = 'fit-content';
    }
    
    static initHoverEffects() {
        // Add ripple effect to buttons
        document.querySelectorAll('.btn-primary, .btn-secondary').forEach(button => {
            button.addEventListener('click', function(e) {
                const ripple = document.createElement('span');
                const rect = this.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                const x = e.clientX - rect.left - size / 2;
                const y = e.clientY - rect.top - size / 2;
                
                ripple.style.cssText = `
                    position: absolute;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.6);
                    transform: scale(0);
                    animation: ripple-animation 0.6s linear;
                    width: ${size}px;
                    height: ${size}px;
                    left: ${x}px;
                    top: ${y}px;
                `;
                
                this.appendChild(ripple);
                
                setTimeout(() => {
                    ripple.remove();
                }, 600);
            });
        });
    }
    
    static initPageTransitions() {
        // Add fade in animation to main content
        const mainContent = document.querySelector('main');
        if (mainContent) {
            mainContent.classList.add('page-transition');
        }
    }
}

// Add CSS for ripple animation
const rippleStyle = document.createElement('style');
rippleStyle.textContent = `
    @keyframes ripple-animation {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    .btn-primary, .btn-secondary {
        position: relative;
        overflow: hidden;
    }
`;
document.head.appendChild(rippleStyle);

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    UIEnhancer.init();
});

// Add confetti effect for successful actions
class Confetti {
    static launch() {
        const confettiCount = 100;
        const colors = ['#2563eb', '#7c3aed', '#10b981', '#f59e0b', '#ef4444'];
        
        for (let i = 0; i < confettiCount; i++) {
            const confetti = document.createElement('div');
            const color = colors[Math.floor(Math.random() * colors.length)];
            
            confetti.style.cssText = `
                position: fixed;
                width: 10px;
                height: 10px;
                background: ${color};
                border-radius: 50%;
                top: -10px;
                left: ${Math.random() * 100}vw;
                opacity: 0.8;
                z-index: 10000;
                pointer-events: none;
            `;
            
            document.body.appendChild(confetti);
            
            // Animation
            const animation = confetti.animate([
                {
                    transform: `translate(0, 0) rotate(0deg)`,
                    opacity: 1
                },
                {
                    transform: `translate(${Math.random() * 200 - 100}px, 100vh) rotate(${Math.random() * 360}deg)`,
                    opacity: 0
                }
            ], {
                duration: Math.random() * 3000 + 2000,
                easing: 'cubic-bezier(0.1, 0.8, 0.1, 1)'
            });
            
            animation.onfinish = () => confetti.remove();
        }
    }
}

// Export for use
window.Confetti = Confetti;
window.UIEnhancer = UIEnhancer;