'use strict';

console.log('Chat.js file loaded successfully');

// Global variables
var usernamePage = document.querySelector('#username-page');
var chatPage = document.querySelector('#chat-page');
var usernameForm = document.querySelector('#usernameForm');
var messageForm = document.querySelector('#messageForm');
var messageInput = document.querySelector('#message');
var messageArea = document.querySelector('#messageArea');
var connectingElement = document.querySelector('.connecting');
var connectedUser = document.querySelector('#connected-user');

var stompClient = null;
var username = null;

var colors = [
    '#2196F3', '#32c787', '#00BCD4', '#ff5652',
    '#ffc107', '#ff85af', '#FF9800', '#39bbb0'
];

console.log('All DOM elements selected');
console.log('Username page element:', usernamePage);
console.log('Chat page element:', chatPage);

// Username form submit handler
usernameForm.addEventListener('submit', function(event) {
    event.preventDefault();
    console.log('Username form submitted');
    
    username = document.querySelector('#username').value.trim();
    console.log('Username entered:', username);
    
    if(username) {
        console.log('Username is valid, hiding username page and showing chat page');
        usernamePage.classList.add('hidden');
        chatPage.classList.remove('hidden');
        
        // Update the connected user display
        connectedUser.textContent = 'Logged in as: ' + username;
        console.log('Updated connected user display');
        
        // Connect to WebSocket
        console.log('Attempting to connect to WebSocket...');
        connect(event);
    } else {
        console.error('Username is empty!');
    }
});

// Connect to WebSocket
function connect(event) {
    console.log('=== Starting WebSocket connection ===');
    
    if(username) {
        console.log('Connecting with username:', username);
        
        // Create SockJS connection
        var socket = new SockJS('/chat');
        console.log('SockJS instance created');
        
        stompClient = Stomp.over(socket);
        console.log('STOMP client created');
        
        // Disable debug output from STOMP (comment this out if you want to see STOMP frames)
        // stompClient.debug = null;
        
        stompClient.connect({}, onConnected, onError);
        console.log('STOMP connect method called');
    } else {
        console.error('Cannot connect: username is null or empty');
    }
    event.preventDefault();
}

// Connection successful callback
function onConnected() {
    console.log('=== WebSocket connection established ===');
    
    // Subscribe to the Public Topic
    stompClient.subscribe('/topic/public', onMessageReceived);
    console.log('Subscribed to /topic/public');
    
    // Tell your username to the server
    var joinMessage = {
        sender: username,
        type: 'JOIN'
    };
    
    console.log('Sending JOIN message:', JSON.stringify(joinMessage));
    stompClient.send("/app/addUser", {}, JSON.stringify(joinMessage));
    console.log('JOIN message sent to /app/addUser');
    
    connectingElement.classList.add('hidden');
    console.log('Hidden connecting element');
}

// Connection error callback
function onError(error) {
    console.error('=== WebSocket connection error ===');
    console.error('Error details:', error);
    
    connectingElement.textContent = 'Could not connect to WebSocket server. Please refresh this page to try again!';
    connectingElement.style.color = 'red';
    console.log('Updated connecting element with error message');
}

// Send message handler
function sendMessage(event) {
    event.preventDefault();
    console.log('=== Sending message ===');
    
    var messageContent = messageInput.value.trim();
    console.log('Message content:', messageContent);
    
    if(messageContent && stompClient) {
        var chatMessage = {
            sender: username,
            content: messageContent,
            type: 'CHAT'
        };
        
        console.log('Chat message object created:', JSON.stringify(chatMessage));
        console.log('Sending to /app/sendMessage');
        
        stompClient.send("/app/sendMessage", {}, JSON.stringify(chatMessage));
        console.log('Message sent successfully');
        
        messageInput.value = '';
        console.log('Message input cleared');
    } else {
        if (!messageContent) {
            console.warn('Message content is empty, not sending');
        }
        if (!stompClient) {
            console.error('STOMP client is null, cannot send message');
        }
    }
}

// Message received callback
function onMessageReceived(payload) {
    console.log('=== Message received ===');
    console.log('Raw payload:', payload);
    
    var message = JSON.parse(payload.body);
    console.log('Parsed message:', JSON.stringify(message));
    console.log('Message type:', message.type);
    console.log('Message sender:', message.sender);
    console.log('Message content:', message.content);
    
    var messageElement = document.createElement('li');
    
    if(message.type === 'JOIN') {
        console.log('Processing JOIN message');
        messageElement.classList.add('event-message');
        message.content = message.sender + ' joined!';
        console.log('JOIN message content set to:', message.content);
    } else if (message.type === 'LEAVE') {
        console.log('Processing LEAVE message');
        messageElement.classList.add('event-message');
        message.content = message.sender + ' left!';
        console.log('LEAVE message content set to:', message.content);
    } else {
        console.log('Processing CHAT message');
        messageElement.classList.add('chat-message');
        
        var avatarElement = document.createElement('i');
        var avatarText = document.createTextNode(message.sender[0]);
        avatarElement.appendChild(avatarText);
        avatarElement.style['background-color'] = getAvatarColor(message.sender);
        console.log('Avatar created for sender:', message.sender);
        
        messageElement.appendChild(avatarElement);
        
        var usernameElement = document.createElement('span');
        var usernameText = document.createTextNode(message.sender);
        usernameElement.appendChild(usernameText);
        messageElement.appendChild(usernameElement);
        console.log('Username element added');
    }
    
    var textElement = document.createElement('p');
    var messageText = document.createTextNode(message.content);
    textElement.appendChild(messageText);
    
    messageElement.appendChild(textElement);
    
    console.log('Appending message element to message area');
    messageArea.appendChild(messageElement);
    messageArea.scrollTop = messageArea.scrollHeight;
    console.log('Message area scrolled to bottom');
    console.log('=== Message processing complete ===');
}

// Get avatar color based on username
function getAvatarColor(messageSender) {
    var hash = 0;
    for (var i = 0; i < messageSender.length; i++) {
        hash = 31 * hash + messageSender.charCodeAt(i);
    }
    var index = Math.abs(hash % colors.length);
    var color = colors[index];
    console.log('Avatar color for', messageSender, ':', color);
    return color;
}

// Attach event listener to message form
messageForm.addEventListener('submit', sendMessage);
console.log('Message form submit event listener attached');

// Log when page is fully loaded
window.addEventListener('load', function() {
    console.log('=== Page fully loaded and ready ===');
    console.log('Current URL:', window.location.href);
    console.log('WebSocket endpoint will be:', window.location.origin + '/chat');
});