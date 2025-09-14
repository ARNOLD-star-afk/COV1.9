// Simple board creation fix
document.addEventListener('DOMContentLoaded', () => {
  const saveBtn = document.getElementById('modalSave');
  const nameInput = document.getElementById('boardName');
  const descInput = document.getElementById('boardDesc');
  
  if (saveBtn) {
    saveBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      
      const name = nameInput.value.trim();
      if (!name) {
        alert('Please enter a board name');
        return;
      }
      
      const desc = descInput.value.trim();
      const typeInput = document.querySelector('input[name="btype"]:checked');
      const type = typeInput ? typeInput.value : 'list';
      
      console.log('Creating board:', { name, desc, type });
      
      try {
        const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;
        
        const response = await fetch('/api/boards/create/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfToken
          },
          body: JSON.stringify({
            title: name,
            description: desc,
            board_type: type
          })
        });
        
        if (response.ok) {
          console.log('Board created successfully');
          window.location.reload(); // Simple reload to show new board
        } else {
          const error = await response.text();
          console.error('Failed to create board:', error);
          alert('Failed to create board: ' + error);
        }
      } catch (error) {
        console.error('Error:', error);
        alert('Error creating board: ' + error.message);
      }
    });
  }
});