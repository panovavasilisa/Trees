#pragma once
#include <iostream>
#include <string>
using namespace std;

namespace AVLNS {

struct Node {
    int key;
    Node* left;
    Node* right;
    int height;

    Node(int key) : key(key), left(nullptr), right(nullptr), height(1) {}
};

int height(Node* p) {
    return p ? p->height : 0;
}

int bfactor(Node* p) {
    return height(p->right) - height(p->left);
}

void fixheight(Node* p) {
    int hl = height(p->left);
    int hr = height(p->right);
    p->height = (hl > hr ? hl : hr) + 1;
}

class AVL {
  public:
    AVL() = default;
    ~AVL() { Clear(); }

    Node* Find(int x) {
        Node* cur = this->root;
        Node* par = cur;
        while (cur != nullptr) {
            if (x == cur->key) {
                return cur;
            } else if (x < cur->key) {
                par = cur;
                cur = cur->left;
            } else {
                par = cur;
                cur = cur->right;
            }
        }
        return par;
    }

    void Insert(int v) {
        root = Insert(root, v);
    }

    void Delete(int v) {
        root = DeleteNode(root, v);
    }

    void Clear() {
        ClearNode(root);
        root = nullptr;
    }

    string ToJSON() {
        return NodeToJSON(root);
    }

  private:
    Node* root = nullptr;

    void ClearNode(Node* p) {
        if (!p) return;
        ClearNode(p->left);
        ClearNode(p->right);
        delete p;
    }

    string NodeToJSON(Node* p) {
        if (!p) return "null";
        return "{\"key\":" + to_string(p->key) +
                ",\"bf\":" + to_string(bfactor(p)) +
                ",\"left\":" + NodeToJSON(p->left) +
                ",\"right\":" + NodeToJSON(p->right) + "}";
    }

    Node* rotateRight(Node* p) {
        Node* q = p->left;
        p->left = q->right;
        q->right = p;
        fixheight(p);
        fixheight(q);
        return q;
    }

    Node* rotateLeft(Node* q) {
        Node* p = q->right;
        q->right = p->left;
        p->left = q;
        fixheight(q);
        fixheight(p);
        return p;
    }

    Node* balance(Node* p) {
        fixheight(p);
        if (bfactor(p) == 2) {
            if (bfactor(p->right) < 0) {
                p->right = rotateRight(p->right);
            }
            return rotateLeft(p);
        }
        if (bfactor(p) == -2) {
            if (bfactor(p->left) > 0) {
                p->left = rotateLeft(p->left);
            }
            return rotateRight(p);
        }
        return p;
    }

    Node* Insert(Node* p, int k) {
        if (!p) return new Node(k);
        if (k == p->key) return p;
        if (k < p->key) {
            p->left = Insert(p->left, k);
        } else {
            p->right = Insert(p->right, k);
        }
        return balance(p);
    }

    Node* MinNode(Node* n) {
        while (n && n->left) {
            n = n->left;
        }
        return n;
    }

    Node* DeleteNode(Node* p, int k) {
        if (!p) return nullptr;
        if (k < p->key) {
            p->left = DeleteNode(p->left, k);
        } else if (k > p->key) {
            p->right = DeleteNode(p->right, k);
        } else {
            if (!p->left || !p->right) {
                Node* child = p->left ? p->left : p->right;
                delete p;
                return child;
            }
            Node* succ = MinNode(p->right);
            p->key = succ->key;
            p->right = DeleteNode(p->right, succ->key);
        }
        return balance(p);
    }
};

}
