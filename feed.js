// feed.js

document.addEventListener("DOMContentLoaded", () => {
  // 1. Seleciona os elementos da página (sem mudança)
  const welcomeMessage = document.getElementById("welcome-message");
  const logoutButton = document.getElementById("logout-button");
  const videoFeedContainer = document.getElementById("video-feed-container");
  
  const token = localStorage.getItem("accessToken");

  if (!token) {
    window.location.href = "index.html"; 
    return;
  }

  fetchUserData(token);
  fetchVideos(token);

  logoutButton.addEventListener("click", () => {
    localStorage.removeItem("accessToken"); 
    window.location.href = "index.html"; 
  });
  
  // --- ATUALIZADO: Event Listener Principal (Event Delegation) ---
  videoFeedContainer.addEventListener("click", async (event) => {
    // 1. Lógica de Like (sem mudança)
    const likeButton = event.target.closest(".like-button");
    if (likeButton) {
      const videoId = likeButton.dataset.videoId;
      await handleLikeClick(videoId, token, likeButton);
      return; // Para a execução aqui
    }

    // --- NOVO: Lógica de Enviar Comentário ---
    // 2. Verificamos se o que foi clicado é um botão de enviar comentário
    const commentSubmitButton = event.target.closest(".comment-submit-button");
    if (commentSubmitButton) {
      // 3. Pegamos o videoId que está no botão
      const videoId = commentSubmitButton.dataset.videoId;
      
      // 4. Chamamos nossa nova função para lidar com o envio
      await handleCommentSubmit(videoId, token);
    }
  });

  
  // --- NOSSAS FUNÇÕES ---

  // (fetchUserData não muda)
  async function fetchUserData(token) {
    try {
      const response = await fetch("http://127.0.0.1:8000/users/me", {
        method: "GET",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (response.ok) {
        const user = await response.json();
        welcomeMessage.textContent = `Olá, ${user.full_name}!`; 
      } else if (response.status === 401) {
        localStorage.removeItem("accessToken");
        window.location.href = "index.html";
      }
    } catch (error) {
      console.error("Erro ao buscar dados do usuário:", error);
    }
  }

  // --- ATUALIZADO: fetchVideos agora também busca os comentários ---
  async function fetchVideos(token) {
    try {
      const response = await fetch("http://127.0.0.1:8000/videos/", {
        method: "GET",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (response.ok) {
        const videos = await response.json();
        videoFeedContainer.innerHTML = ""; 
        
        // Para cada vídeo, criamos o post E buscamos seus comentários
        videos.forEach(video => {
          const videoElement = createVideoPost(video);
          videoFeedContainer.appendChild(videoElement);
          
          // --- NOVO: Chama a função para carregar os comentários ---
          // Encontra a "caixa" de comentários que acabamos de criar
          const commentList = videoElement.querySelector(".comment-list");
          fetchComments(video.id, token, commentList);
        });
      }
    } catch (error) {
      console.error("Erro ao buscar vídeos:", error);
      videoFeedContainer.innerHTML = "<p class='text-red-500'>Falha ao carregar o feed.</p>";
    }
  }

  // --- ATUALIZADO: createVideoPost agora inclui a seção de comentários ---
  function createVideoPost(video) {
    const videoUrl = video.url;
    let embedUrl = "https://www.youtube.com/embed/5m4J-1-L-sA"; // Padrão
    try {
      const urlObj = new URL(videoUrl);
      if (urlObj.hostname.includes("youtube.com")) {
        const videoId = urlObj.searchParams.get("v");
        if (videoId) {
          embedUrl = `https://www.youtube.com/embed/${videoId}`;
        }
      }
    } catch (e) { console.warn("URL do vídeo não é válida:", videoUrl); }

    const article = document.createElement("article");
    article.className = "rounded-lg bg-white p-6 shadow-md";
    
    // ATUALIZADO: HTML agora tem a seção de comentários
    article.innerHTML = `
      <h2 class="mb-2 text-xl font-semibold text-gray-900">${video.title}</h2>
      <p class="mb-4 text-gray-600">${video.description}</p>
      <div class="aspect-video">
        <iframe class="h-full w-full rounded-lg" src="${embedUrl}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
      </div>
      
      <div class="mt-4 flex items-center space-x-4 border-b pb-4">
        <button class="like-button flex items-center space-x-1 text-gray-500 hover:text-red-500" data-video-id="${video.id}">
          <span class="text-xl">♥</span> 
          <span>Like</span>
        </button>
        <button class="flex items-center space-x-1 text-gray-500 hover:text-indigo-500">
          <span>💬</span>
          <span>Comentar</span>
        </button>
      </div>

      <div class="mt-4 space-y-4">
        <div class="comment-list space-y-3">
          </div>

        <div class="flex space-x-2">
          <input 
            type="text" 
            id="comment-input-${video.id}" 
            class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500" 
            placeholder="Escreva um comentário..."
          >
          <button 
            class="comment-submit-button rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            data-video-id="${video.id}"
          >
            Enviar
          </button>
        </div>
      </div>
    `;
    return article;
  }
  
  // (handleLikeClick não muda)
  async function handleLikeClick(videoId, token, buttonElement) {
    try {
      const response = await fetch(`http://127.0.0.1:8000/videos/${videoId}/like`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (response.ok) {
        const result = await response.json();
        if (result.liked === true) {
          buttonElement.classList.add("text-red-500");
          buttonElement.classList.remove("text-gray-500");
        } else {
          buttonElement.classList.remove("text-red-500");
          buttonElement.classList.add("text-gray-500");
        }
      } else { alert("Falha ao curtir o vídeo."); }
    } catch (error) { console.error("Erro ao processar o like:", error); }
  }

  // --- NOVO: Função para criar o HTML de um comentário ---
  function createCommentElement(comment) {
    const commentDiv = document.createElement("div");
    commentDiv.className = "flex space-x-2 text-sm";
    
    // Um avatar simples
    commentDiv.innerHTML = `
      <span class="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-xs font-semibold text-gray-600">
        ${comment.owner.full_name.substring(0, 2).toUpperCase()}
      </span>
      <div class="flex-1 rounded-md bg-gray-100 px-3 py-2">
        <span class="font-semibold text-gray-900">${comment.owner.full_name}</span>
        <p class="text-gray-700">${comment.text}</p>
      </div>
    `;
    return commentDiv;
  }

  // --- NOVO: Função para buscar os comentários de um vídeo ---
  async function fetchComments(videoId, token, commentListElement) {
    try {
      const response = await fetch(`http://127.0.0.1:8000/videos/${videoId}/comments`, {
        method: "GET",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (response.ok) {
        const comments = await response.json();
        commentListElement.innerHTML = ""; // Limpa a caixa
        comments.forEach(comment => {
          const commentElement = createCommentElement(comment);
          commentListElement.appendChild(commentElement); // Adiciona na ordem
        });
      }
    } catch (error) {
      console.error("Erro ao buscar comentários:", error);
    }
  }

  // --- NOVO: Função para lidar com o envio de um comentário ---
  async function handleCommentSubmit(videoId, token) {
    // 1. Pega o campo de input específico daquele vídeo
    const inputElement = document.getElementById(`comment-input-${videoId}`);
    const commentText = inputElement.value;

    // 2. Não envia se o texto estiver vazio
    if (!commentText.trim()) {
      return; 
    }

    try {
      // 3. Chama a API para criar o comentário
      const response = await fetch(`http://127.0.0.1:8000/videos/${videoId}/comments`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: commentText }),
      });

      if (response.ok) {
        const newComment = await response.json();
        
        // 4. Sucesso! Cria o elemento HTML do novo comentário
        const commentElement = createCommentElement(newComment);
        
        // 5. Adiciona o novo comentário no topo da lista
        const commentList = inputElement.closest(".space-y-4").querySelector(".comment-list");
        commentList.prepend(commentElement); // .prepend() coloca no início

        // 6. Limpa o campo de input
        inputElement.value = "";
      } else {
        alert("Falha ao enviar o comentário. Tente novamente.");
      }
    } catch (error) {
      console.error("Erro ao enviar comentário:", error);
      alert("Erro de conexão ao comentar.");
    }
  }

});