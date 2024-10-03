
class Node:
    # Initialize a node with a value
    def __init__(self, value):
        self.value = value  # Store the node's data
        self.next = None    # Initialize the next pointer to None

class LinkedList:
    # Initialize an empty linked list
    def __init__(self):
        self.head = None  # The head of the list starts as None

    # Method to append a new value to the list
    def append(self, value):
        new_node = Node(value)  # Create a new node with the given value
        if not self.head:  # Check if the list is empty
            self.head = new_node  # Set head to the new node
        else:
            current = self.head  # Start from the head
            while current.next:  # Traverse to the end of the list
                current = current.next
            current.next = new_node  # Append the new node at the end

    # Method to display the linked list
    def display(self):
        current = self.head  # Start from the head
        while current:  # While there are nodes in the list
            print(current.value, end=" -> ")  # Print the current node's value
            current = current.next  # Move to the next node
        print("None")  # Indicate the end of the list

    # Method to delete a node with a specific value
    def delete(self, value):
        current = self.head  # Start from the head
        if current and current.value == value:  # Check if head needs to be deleted
            self.head = current.next  # Move head to the next node
            return
        while current:  # Traverse the list
            if current.next and current.next.value == value:  # Node to delete found
                current.next = current.next.next  # Bypass the node to delete it
                return
            current = current.next  # Move to the next node
