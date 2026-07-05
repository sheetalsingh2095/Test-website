document.addEventListener('DOMContentLoaded', () => {
  // 1. Header Scroll Effect
  const header = document.querySelector('header');
  const checkScroll = () => {
    if (window.scrollY > 30) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', checkScroll);
  checkScroll(); // Initial check

  // 2. Mobile Menu Toggle
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      menuToggle.classList.toggle('active');
      navLinks.classList.toggle('active');
    });

    // Close mobile menu when clicking a link
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('active');
        navLinks.classList.remove('active');
      });
    });
  }

  // 3. Spotlight effect for Glassmorphic Cards
  const cards = document.querySelectorAll('.glass-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--x', `${x}px`);
      card.style.setProperty('--y', `${y}px`);
    });
  });

  // 4. Scroll Reveal Animations (Intersection Observer)
  const revealElements = document.querySelectorAll('.animate-on-scroll');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animated');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });
  revealElements.forEach(el => revealObserver.observe(el));

  // 5. Count-Up Statistics
  const statNumbers = document.querySelectorAll('.stat-number');
  const countUp = (element) => {
    const target = parseInt(element.getAttribute('data-target'), 10);
    const suffix = element.getAttribute('data-suffix') || '';
    const duration = 2000; // ms
    const stepTime = 30; // ms
    const steps = duration / stepTime;
    const increment = target / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        element.textContent = target.toLocaleString() + suffix;
        clearInterval(timer);
      } else {
        element.textContent = Math.floor(current).toLocaleString() + suffix;
      }
    }, stepTime);
  };

  const statsObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        countUp(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  statNumbers.forEach(num => statsObserver.observe(num));

  // 6. Testimonials Carousel
  const track = document.querySelector('.carousel-track');
  const slides = document.querySelectorAll('.carousel-slide');
  const dots = document.querySelectorAll('.carousel-dot');
  
  if (track && slides.length > 0) {
    let currentIndex = 0;
    let autoplayTimer;

    const updateCarousel = (index) => {
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach(dot => dot.classList.remove('active'));
      if (dots[index]) {
        dots[index].classList.add('active');
      }
      currentIndex = index;
    };

    const startAutoplay = () => {
      autoplayTimer = setInterval(() => {
        let nextIndex = (currentIndex + 1) % slides.length;
        updateCarousel(nextIndex);
      }, 6000);
    };

    const stopAutoplay = () => {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
      }
    };

    dots.forEach((dot, index) => {
      dot.addEventListener('click', () => {
        stopAutoplay();
        updateCarousel(index);
        startAutoplay();
      });
    });

    // Start autoplay initially
    startAutoplay();
  }

  // 7. Contact Form Logic & Validation
  const contactForm = document.getElementById('contactForm');
  const modalOverlay = document.getElementById('successModal');
  const closeModalBtn = document.getElementById('closeModal');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      let isValid = true;
      const inputs = contactForm.querySelectorAll('input[required], textarea[required]');
      
      inputs.forEach(input => {
        const errorEl = document.getElementById(`${input.id}Error`);
        if (!input.value.trim()) {
          isValid = false;
          if (errorEl) errorEl.style.display = 'block';
          input.style.borderColor = '#ef4444';
        } else {
          if (errorEl) errorEl.style.display = 'none';
          input.style.borderColor = 'var(--glass-border)';
          
          // Specific Email regex check
          if (input.type === 'email') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(input.value.trim())) {
              isValid = false;
              if (errorEl) {
                errorEl.textContent = 'Please enter a valid email address.';
                errorEl.style.display = 'block';
              }
              input.style.borderColor = '#ef4444';
            }
          }
        }
      });

      if (isValid) {
        const formData = {
          name: document.getElementById('userName').value.trim(),
          email: document.getElementById('userEmail').value.trim(),
          subject: document.getElementById('formSubject').value.trim(),
          message: document.getElementById('formMessage').value.trim()
        };

        // Submit to python API server
        fetch('/api/enquiry', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        })
        .then(response => {
          if (!response.ok) throw new Error('API server returned error.');
          return response.json();
        })
        .then(result => {
          if (result.status === 'success') {
            if (modalOverlay) {
              modalOverlay.classList.add('active');
            }
            contactForm.reset();
          } else {
            alert('Failed to submit: ' + result.message);
          }
        })
        .catch(error => {
          console.error('Error:', error);
          alert('Could not submit inquiry. Please ensure the server is active.');
        });
      }
    });

    // Dynamic error clearing on typing
    const allFormInputs = contactForm.querySelectorAll('input, textarea');
    allFormInputs.forEach(input => {
      input.addEventListener('input', () => {
        const errorEl = document.getElementById(`${input.id}Error`);
        if (errorEl) errorEl.style.display = 'none';
        input.style.borderColor = 'var(--glass-border)';
      });
    });
  }

  if (closeModalBtn && modalOverlay) {
    closeModalBtn.addEventListener('click', () => {
      modalOverlay.classList.remove('active');
    });
    // Close modal when clicking outside contents
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        modalOverlay.classList.remove('active');
      }
    });
  }
});
